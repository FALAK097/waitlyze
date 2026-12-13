import { providers, providerDefinition } from "@/lib/forms/import-providers.mjs";
import { integrationAccess } from "@/lib/integrations/access";
import { getComposio } from "@/lib/integrations/composio.mjs";
import prisma from "@/lib/prisma";

export async function POST(request) {
  const access = await integrationAccess(request, { manage: true });
  if (access.response) return access.response;
  const body = await request.json().catch(() => null);
  const format = body?.format;
  const id = body?.formId;
  const fail = (error, status = 400) => Response.json({ error }, { status });
  if (
    typeof format !== "string" ||
    !Object.hasOwn(providers, format) ||
    typeof id !== "string" ||
    !/^[a-zA-Z0-9_-]{3,160}$/.test(id)
  )
    return fail("Enter a valid form ID.");
  const workspaceId = access.workspace.id;
  const { toolkit, tool: slug, argument, name } = providers[format];
  try {
    let raw;
    if (format === "youform") {
      const key = body.apiKey;
      if (typeof key !== "string" || !key.trim() || key.length > 2048)
        return fail("Enter your Youform API key.");
      const response = await fetch("https://app.youform.com/api/forms/" + id, {
        headers: { Authorization: "Bearer " + key.trim(), Accept: "application/json" },
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) return fail("Check your Youform link and API key.", 422);
      raw = await response.json();
    } else {
      const accounts = await prisma.workspaceComposioConnection.findMany({
        where: { workspaceId, toolkitSlug: toolkit, status: "ACTIVE" },
        select: { id: true, connectedAccountId: true, accountLabel: true },
        orderBy: { createdAt: "asc" },
        take: 50,
      });
      if (!accounts.length) return fail("Connect " + name + " in Integrations, then try again.");
      const selected = body.connectionId
        ? accounts.find((a) => a.id === body.connectionId)
        : accounts.length === 1
          ? accounts[0]
          : null;
      if (!selected)
        return Response.json(
          {
            error: "Choose the account that owns this form.",
            accounts: accounts.map((a, i) => ({
              value: a.id,
              label: a.accountLabel || name + " account " + (i + 1),
            })),
          },
          { status: 409, headers: { "Cache-Control": "private, no-store" } },
        );
      const session = await getComposio().sessions.create(workspaceId, {
        toolkits: [toolkit],
        connectedAccounts: { [toolkit]: selected.connectedAccountId },
        tools: { [toolkit]: { enable: [slug] } },
        manageConnections: false,
        sandbox: { enable: false },
      });
      const result = await session.execute(slug, { [argument]: id });
      if (result.resultType !== "completed")
        return fail("Check the form link and your account access.", 422);
      raw = result.data;
    }
    const definition = [
      raw,
      raw?.data,
      raw?.response_data,
      raw?.data?.response_data,
      raw?.form,
      raw?.data?.form,
    ]
      .map((item) => providerDefinition(format, item))
      .find(Boolean);
    if (!definition)
      return fail("No questions found. Check the link or upload a form definition.", 422);
    const source = JSON.stringify(definition);
    if (source.length > 128000)
      return fail("This form is too large. Paste a smaller selection of questions.");
    return Response.json({ source }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return fail("Couldn’t reach the connected app. Try again or paste the form JSON.", 502);
  }
}
