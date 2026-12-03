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

export async function listComposioToolkits({
  userId,
  search = "",
  category = "",
  cursor = "",
} = {}) {
  const apiKey = getComposioApiKey();
  const client = getComposio();
  const url = new URL("https://backend.composio.dev/api/v3.1/toolkits");
  url.searchParams.set("limit", "100");
  url.searchParams.set("sort_by", "alphabetically");
  url.searchParams.set("type", "all");
  if (userId) url.searchParams.set("user_id", userId);
  if (search) url.searchParams.set("search", search);
  if (category) url.searchParams.set("category", category);
  if (cursor) url.searchParams.set("cursor", cursor);

  const [response, categories] = await Promise.all([
    fetch(url, {
      headers: { "x-api-key": apiKey, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    }),
    client.toolkits.listCategories({ signal: AbortSignal.timeout(12_000) }),
  ]);
  if (!response.ok) {
    const error = new Error("Integration catalog request failed.");
    error.code = "COMPOSIO_CATALOG_FAILED";
    throw error;
  }
  const payload = await response.json();
  if (!payload || !Array.isArray(payload.items)) {
    const error = new Error("Integration catalog response was invalid.");
    error.code = "COMPOSIO_CATALOG_FAILED";
    throw error;
  }
  return {
    items: payload.items,
    nextCursor: typeof payload.next_cursor === "string" ? payload.next_cursor : null,
    categories: (categories.items || []).map((item) => ({
      slug: item.id,
      name: item.name,
    })),
  };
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
  if (error?.code === "COMPOSIO_NOT_CONFIGURED")
    return {
      status: 503,
      error: "App integrations are not configured yet. Ask a workspace owner to finish setup.",
    };
  return { status: 502, error: "Could not reach the integration service. Try again shortly." };
}
