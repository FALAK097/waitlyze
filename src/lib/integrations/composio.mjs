import { Composio } from "@composio/core";

import { env } from "@/lib/env.mjs";

let composio;
let cachedApiKey = "";

function getComposioApiKey() {
  return (process.env.COMPOSIO_API_KEY || env.COMPOSIO_API_KEY || "").trim();
}

export function getComposio() {
  const apiKey = getComposioApiKey();
  if (!apiKey) {
    const error = new Error("App integrations are not configured for this deployment.");
    error.code = "COMPOSIO_NOT_CONFIGURED";
    throw error;
  }

  if (!composio || cachedApiKey !== apiKey) {
    composio = new Composio({ apiKey });
    cachedApiKey = apiKey;
  }
  return composio;
}

// Fetch the curated slugs directly: the first alphabetical page of the full
// catalog does not contain most of the apps offered by Waitlyze.
export async function listComposioToolkits(slugs) {
  const items = await getComposio().toolkits.getMany(
    slugs,
    { limit: 100 },
    {
      signal: AbortSignal.timeout(12_000),
    },
  );
  if (!Array.isArray(items)) {
    const error = new Error("Integration catalog response was invalid.");
    error.code = "COMPOSIO_CATALOG_FAILED";
    throw error;
  }
  return items;
}

export function normalizeComposioToolkitSlug(value) {
  const slug = typeof value === "string" ? value.trim().toLowerCase() : "";
  return /^[a-z0-9][a-z0-9_]{0,99}$/.test(slug) ? slug : null;
}

const DESTRUCTIVE_TOOL_SLUG_RE =
  /(?:^|_)(?:DELETE|REMOVE|REVOKE|ARCHIVE|DESTROY|PURGE|UNSUBSCRIBE)(?:_|$)/i;
const DESTRUCTIVE_TOOL_TEXT_RE = /\b(delete|remove|revoke|archive|destroy|purge|unsubscribe)\b/i;

export function toolkitRequiresAuth(toolkit) {
  if (!toolkit || typeof toolkit !== "object") return false;
  const rawModes = [
    ...(Array.isArray(toolkit.authConfigDetails)
      ? toolkit.authConfigDetails.map((detail) => detail?.mode)
      : []),
    ...(Array.isArray(toolkit.composioManagedAuthSchemes)
      ? toolkit.composioManagedAuthSchemes
      : []),
    ...(Array.isArray(toolkit.authSchemes) ? toolkit.authSchemes : []),
  ];
  const modes = rawModes
    .map((mode) => (typeof mode === "string" ? mode.trim().toUpperCase() : ""))
    .filter((mode) => Boolean(mode) && mode !== "NO_AUTH");
  return modes.length > 0;
}

export async function composioSessionAuthConfig(composio, toolkit) {
  const managed = toolkit.composioManagedAuthSchemes || [];
  // Managed OAuth and hosted API-key flows need no project override. Only
  // OAuth-only toolkits without managed auth need an existing custom config.
  const modes = (toolkit.authConfigDetails || []).map((detail) => detail.mode);
  if (managed.length || modes.some((mode) => mode !== "OAUTH2")) return {};

  const response = await composio.authConfigs.list({ toolkit: toolkit.slug, limit: 100 });
  const enabled = (response.items || []).filter(
    (config) => config.toolkit?.slug === toolkit.slug && config.status === "ENABLED",
  );
  const sessionEnabled = enabled.filter((config) => config.isEnabledForToolRouter);
  const candidates = sessionEnabled.length ? sessionEnabled : enabled;
  // Never choose arbitrarily between configs with different scopes/credentials.
  if (candidates.length !== 1 || response.nextCursor) {
    const error = new Error("This integration needs a project OAuth configuration.");
    error.code = "COMPOSIO_AUTH_CONFIG_REQUIRED";
    throw error;
  }
  return { authConfigs: { [toolkit.slug]: candidates[0].id } };
}

export async function findWorkspaceComposioAccount(
  composio,
  { workspaceId, toolkitSlug, connectedAccountId },
) {
  let cursor;
  for (let page = 0; page < 20; page += 1) {
    const response = await composio.connectedAccounts.list({
      userIds: [workspaceId],
      toolkitSlugs: [toolkitSlug],
      limit: 50,
      ...(cursor ? { cursor } : {}),
    });
    const items = Array.isArray(response?.items) ? response.items : [];
    const matched = items.find((item) => item?.id === connectedAccountId);
    if (matched) return { account: matched, exhausted: false };
    if (!response?.nextCursor) {
      return { account: null, exhausted: true };
    }
    if (response.nextCursor === cursor) {
      return { account: null, exhausted: false };
    }
    cursor = response.nextCursor;
  }
  return { account: null, exhausted: false };
}

export function isSafeComposioTool(tool) {
  const slug = typeof tool?.slug === "string" ? tool.slug : "";
  if (!slug) return false;
  if (Array.isArray(tool?.tags) && tool.tags.includes("destructiveHint")) return false;
  const text = `${slug} ${tool?.name || ""} ${tool?.description || ""}`;
  return !DESTRUCTIVE_TOOL_SLUG_RE.test(slug) && !DESTRUCTIVE_TOOL_TEXT_RE.test(text);
}

export function safeComposioAccountLabel(account) {
  const value =
    account?.state?.val?.displayName ||
    account?.state?.displayName ||
    account?.state?.val?.email ||
    account?.state?.email;
  return typeof value === "string"
    ? value
        .replace(/[\r\n]/g, " ")
        .trim()
        .slice(0, 120)
    : null;
}

export function composioApiErrorResponse(error) {
  // Provider messages can contain credentials or action inputs. Log only the
  // identifiers needed to correlate a failure with Composio/Worker logs.
  console.error("Composio request failed", {
    code: error?.code || error?.name || "UNKNOWN",
    status: error?.status || error?.cause?.status || null,
    requestId: error?.request_id || error?.cause?.request_id || null,
  });
  if (error?.code === "COMPOSIO_AUTH_CONFIG_REQUIRED")
    return {
      status: 503,
      error:
        "This app needs an OAuth configuration. Contact Waitlyze support to finish connection setup.",
    };
  if (error?.code === "COMPOSIO_NOT_CONFIGURED")
    return {
      status: 503,
      error: "App integrations are not configured yet. Ask a workspace owner to finish setup.",
    };
  return { status: 502, error: "Could not reach the integration service. Try again shortly." };
}
