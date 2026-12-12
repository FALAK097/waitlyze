import { integrationAccess } from "@/lib/integrations/access";
import { getComposio } from "@/lib/integrations/composio.mjs";
import prisma from "@/lib/prisma";

export async function POST(request) {
  const access = await integrationAccess(request, { manage: true });
  if (access.response) return access.response;
  const body = await request.json().catch(() => null);
  const toolkit = body?.format;
  const id = body?.formId;
  const fail = (error, status = 400) => Response.json({ error }, { status });
  if (
    !["googleforms", "typeform"].includes(toolkit) ||
    typeof id !== "string" ||
    !/^[a-zA-Z0-9_-]{3,160}$/.test(id)
  )
    return fail("Enter a valid form ID.");
  const workspaceId = access.workspace.id;
  const accounts = await prisma.workspaceComposioConnection.findMany({
    where: { workspaceId, toolkitSlug: toolkit, status: "ACTIVE" },
    select: { connectedAccountId: true },
    take: 2,
  });
  if (!accounts.length)
    return fail("Connect this app in Integrations first, or paste the form JSON below.");
  if (accounts.length > 1)
    return fail(
      "Multiple accounts are connected. Paste the form JSON below to choose the right source.",
    );
  const google = toolkit === "googleforms";
  const slug = google ? "GOOGLEFORMS_GET_FORM" : "TYPEFORM_GET_FORM";
  try {
    const session = await getComposio().sessions.create(workspaceId, {
      toolkits: [toolkit],
      connectedAccounts: { [toolkit]: accounts[0].connectedAccountId },
      tools: { [toolkit]: { enable: [slug] } },
      manageConnections: false,
      sandbox: { enable: false },
    });
    const result = await session.execute(slug, google ? { formId: id } : { form_id: id });
    const definition = [
      result.data,
      result.data?.data,
      result.data?.response_data,
      result.data?.data?.response_data,
    ].find((item) => Array.isArray(item?.[google ? "items" : "fields"]));
    if (result.resultType !== "completed" || !definition)
      return fail("Couldn’t read this form. Check the ID and account access.", 422);
    const source = JSON.stringify(
      google
        ? { items: definition.items, settings: definition.settings }
        : {
            fields: definition.fields,
            welcome_screens: definition.welcome_screens,
            thankyou_screens: definition.thankyou_screens,
          },
    );
    if (source.length > 128000)
      return fail("This form is too large. Paste a smaller selection of questions.");
    return Response.json({ source }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return fail("Couldn’t reach the connected app. Try again or paste the form JSON.", 502);
  }
}
