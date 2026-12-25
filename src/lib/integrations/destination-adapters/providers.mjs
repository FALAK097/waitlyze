import { DestinationSyncError } from "../destination-errors.mjs";
import {
  contactParts,
  executeComposioDestinationTool,
  loadConsentedSignup,
  providerRecordId,
} from "./composio-runtime.mjs";

function settingsFor(destination) {
  return destination.settings && typeof destination.settings === "object"
    ? destination.settings
    : {};
}

function requiredSetting(settings, key) {
  const value = typeof settings[key] === "string" ? settings[key].trim() : "";
  if (!value) throw new DestinationSyncError(`DESTINATION_SETTING_${key.toUpperCase()}_REQUIRED`);
  return value;
}

function sheetEventData(event) {
  if (event.type === "reward.unlocked") {
    return {
      reward: typeof event.data?.reward === "string" ? event.data.reward : "",
      referrals: Number.isInteger(event.data?.referrals) ? event.data.referrals : null,
    };
  }
  if (event.type === "referral.completed") return {};
  return {};
}

export async function syncResendDestination({ db, destination, connection, event }) {
  if (!["signup.verified", "referral.completed", "reward.unlocked"].includes(event.type))
    throw new DestinationSyncError("RESEND_EVENT_UNSUPPORTED");
  const signup = await loadConsentedSignup(db, destination, event.sourceId, event.type);
  if (signup.skipped) return signup;
  const { firstName, lastName } = contactParts(signup);
  const base = {
    id_or_email: signup.email,
    first_name: firstName,
    last_name: lastName,
    unsubscribed: false,
  };
  let result;
  try {
    result = await executeComposioDestinationTool({
      connection,
      workspaceId: destination.workspaceId,
      toolSlug: "RESEND_UPDATE_CONTACT",
      arguments_: base,
    });
  } catch (error) {
    if (error?.code !== "ACTION_NOT_COMPLETED") throw error;
    result = await executeComposioDestinationTool({
      connection,
      workspaceId: destination.workspaceId,
      toolSlug: "RESEND_CREATE_CONTACT_V2",
      arguments_: {
        email: signup.email,
        first_name: firstName,
        last_name: lastName,
        unsubscribed: false,
      },
    });
  }
  return { providerRecordId: providerRecordId(result) };
}

export async function syncKitDestination({ db, destination, connection, event }) {
  if (!["signup.verified", "referral.completed", "reward.unlocked"].includes(event.type))
    throw new DestinationSyncError("KIT_EVENT_UNSUPPORTED");
  const signup = await loadConsentedSignup(db, destination, event.sourceId, event.type);
  if (signup.skipped) return signup;
  const { firstName } = contactParts(signup);
  const result = await executeComposioDestinationTool({
    connection,
    workspaceId: destination.workspaceId,
    toolSlug: "KIT_CREATE_SUBSCRIBER",
    arguments_: {
      email_address: signup.email,
      first_name: firstName,
      state: "active",
    },
  });
  return { providerRecordId: providerRecordId(result) };
}

export async function syncAttioDestination({ db, destination, connection, event }) {
  if (!["signup.verified", "referral.completed", "reward.unlocked"].includes(event.type))
    throw new DestinationSyncError("ATTIO_EVENT_UNSUPPORTED");
  const signup = await loadConsentedSignup(db, destination, event.sourceId, event.type);
  if (signup.skipped) return signup;
  const { firstName, lastName } = contactParts(signup);
  const fullName = [firstName, lastName].filter(Boolean).join(" ") || signup.email;
  const result = await executeComposioDestinationTool({
    connection,
    workspaceId: destination.workspaceId,
    toolSlug: "ATTIO_ASSERT_PERSON",
    arguments_: {
      matching_attribute: "email_addresses",
      values: {
        email_addresses: [{ email_address: signup.email }],
        name: [{ full_name: fullName, first_name: firstName, last_name: lastName }],
        ...(signup.phone ? { phone_numbers: [{ original_phone_number: signup.phone }] } : {}),
      },
    },
  });
  return { providerRecordId: providerRecordId(result) };
}

export async function syncHubSpotDestination({ db, destination, connection, event }) {
  if (!["signup.verified", "referral.completed", "reward.unlocked"].includes(event.type))
    throw new DestinationSyncError("HUBSPOT_EVENT_UNSUPPORTED");
  const signup = await loadConsentedSignup(db, destination, event.sourceId, event.type);
  if (signup.skipped) return signup;
  const { firstName, lastName } = contactParts(signup);
  const workspaceId = destination.workspaceId;
  const search = await executeComposioDestinationTool({
    connection,
    workspaceId,
    toolSlug: "HUBSPOT_SEARCH_CONTACTS_BY_CRITERIA",
    arguments_: {
      filterGroups: [{ filters: [{ propertyName: "email", operator: "EQ", value: signup.email }] }],
      properties: ["email"],
      limit: 1,
    },
  });
  const candidate = search?.data?.results?.[0] || search?.data?.data?.results?.[0];
  const match =
    typeof candidate?.properties?.email === "string" &&
    candidate.properties.email.toLowerCase() === signup.email.toLowerCase()
      ? candidate
      : null;
  const properties = {
    email: signup.email,
    ...(firstName ? { firstname: firstName } : {}),
    ...(lastName ? { lastname: lastName } : {}),
    ...(signup.phone ? { phone: signup.phone } : {}),
    lifecyclestage: "lead",
  };
  const result = match?.id
    ? await executeComposioDestinationTool({
        connection,
        workspaceId,
        toolSlug: "HUBSPOT_UPDATE_CONTACT",
        arguments_: { contactId: match.id, properties },
      })
    : await executeComposioDestinationTool({
        connection,
        workspaceId,
        toolSlug: "HUBSPOT_CREATE_CONTACT",
        arguments_: properties,
      });
  return { providerRecordId: providerRecordId(result) || match?.id || null };
}

export async function syncGoogleSheetsDestination({ db, destination, connection, event }) {
  if (
    !["signup.verified", "form.response.created", "referral.completed", "reward.unlocked"].includes(
      event.type,
    )
  )
    throw new DestinationSyncError("SHEETS_EVENT_UNSUPPORTED");
  const settings = settingsFor(destination);
  const spreadsheetId = requiredSetting(settings, "spreadsheetId");
  const range = requiredSetting(settings, "range");
  const signup = await loadConsentedSignup(db, destination, event.sourceId, event.type);
  if (signup.skipped) return signup;
  const result = await executeComposioDestinationTool({
    connection,
    workspaceId: destination.workspaceId,
    toolSlug: "GOOGLESHEETS_SPREADSHEETS_VALUES_APPEND",
    arguments_: {
      spreadsheetId,
      range,
      values: [
        [
          signup.email,
          signup.waitList?.publicSlug || "",
          event.type,
          JSON.stringify(sheetEventData(event)),
          new Date().toISOString(),
        ],
      ],
      majorDimension: "ROWS",
      valueInputOption: "RAW",
      insertDataOption: "INSERT_ROWS",
      includeValuesInResponse: false,
    },
  });
  return { providerRecordId: providerRecordId(result) };
}

export async function syncAirtableDestination({ db, destination, connection, event }) {
  if (!["signup.verified", "referral.completed", "reward.unlocked"].includes(event.type))
    throw new DestinationSyncError("AIRTABLE_EVENT_UNSUPPORTED");
  const settings = settingsFor(destination);
  const baseId = requiredSetting(settings, "baseId");
  const tableId = requiredSetting(settings, "tableId");
  const signup = await loadConsentedSignup(db, destination, event.sourceId, event.type);
  if (signup.skipped) return signup;
  const result = await executeComposioDestinationTool({
    connection,
    workspaceId: destination.workspaceId,
    toolSlug: "AIRTABLE_CREATE_RECORDS",
    arguments_: {
      base_id: baseId,
      table_id: tableId,
      records: [
        { fields: { Email: signup.email, Source: signup.waitList?.publicSlug || "Waitlyze" } },
      ],
    },
  });
  return { providerRecordId: providerRecordId(result) };
}

export async function syncNotionDestination({ db, destination, connection, event }) {
  if (!["signup.verified", "referral.completed", "reward.unlocked"].includes(event.type)) {
    throw new DestinationSyncError("NOTION_EVENT_UNSUPPORTED");
  }
  const databaseId = requiredSetting(settingsFor(destination), "databaseId");
  const signup = await loadConsentedSignup(db, destination, event.sourceId, event.type);
  if (signup.skipped) return signup;
  const result = await executeComposioDestinationTool({
    connection,
    workspaceId: destination.workspaceId,
    toolSlug: "NOTION_INSERT_ROW_DATABASE",
    arguments_: {
      database_id: databaseId,
      properties: [
        { name: "Email", type: "email", value: signup.email },
        { name: "Source", type: "rich_text", value: signup.waitList?.publicSlug || "Waitlyze" },
      ],
    },
  });
  return { providerRecordId: providerRecordId(result) };
}
