export const CLOUD_ENDPOINT = "https://waitlyze.com/mcp";

// Keep the published ChatGPT app URL canonical so a stale deployment
// environment variable cannot send visitors back to the setup documentation.
export const CHATGPT_PLUGIN_URL =
  "https://chatgpt.com/plugins/plugin_asdk_app_6afd52b1b0b88191909f9dce4b695620";

const API_KEY_PATTERN = /^wl2_[a-f0-9]{32}_[A-Za-z0-9_-]{43}$/;
export const DEFAULT_TOKEN_HINT = "<YOUR_WAITLYZE_API_KEY>";
const SLUG_PATTERN = /^[a-z0-9-]+$/i;

const shellQuote = (value) => "'" + String(value).replaceAll("'", "'\"'\"'") + "'";

export function isValidMcpApiKey(value) {
  return typeof value === "string" && API_KEY_PATTERN.test(value);
}

function isUnsafeControlChar(code) {
  return (
    code < 32 ||
    (code >= 0x7f && code <= 0x9f) ||
    (code >= 0x200b && code <= 0x200f) ||
    (code >= 0x202a && code <= 0x202e) ||
    (code >= 0x2066 && code <= 0x2069) ||
    code === 0xfeff
  );
}

function sanitizeProjectName(value) {
  const cleaned = Array.from(String(value ?? ""), (ch) => {
    const code = ch.charCodeAt(0);
    if (isUnsafeControlChar(code)) return " ";
    if (ch === '"' || ch === "`") return "";
    return ch;
  }).join("");
  return cleaned.replace(/\s+/g, " ").trim().slice(0, 100);
}

function sanitizePublicSlug(value) {
  const raw = String(value ?? "")
    .trim()
    .replace(/^-+|-+$/g, "");
  return SLUG_PATTERN.test(raw) ? raw.slice(0, 48) : "";
}

function resolveProjectContext({ projectName = "", projectKind = null, publicSlug = "" } = {}) {
  const safeName = sanitizeProjectName(projectName);
  const safeSlug = sanitizePublicSlug(publicSlug);
  const kindLabel = projectKind === "FORM" ? "form" : "waitlist";
  const prefix = projectKind === "FORM" ? "f" : "w";
  return { safeName, safeSlug, kindLabel, prefix, hasProject: Boolean(safeName && safeSlug) };
}

// Connection examples are generated locally. Never accept credentials in this URL.
export function normalizeMcpEndpoint(value = CLOUD_ENDPOINT) {
  const url = new URL(value);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !(local && url.protocol === "http:")) {
    throw new Error("Use HTTPS, or HTTP on localhost for local development.");
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new Error("Use an instance URL without credentials, query parameters, or a fragment.");
  }
  const path = url.pathname.replace(/\/+$/, "");
  if (path && path !== "/mcp") {
    throw new Error("Enter the instance origin or its /mcp endpoint.");
  }
  return `${url.origin}/mcp`;
}

export function buildMcpConnectionPrompt({
  projectName = "",
  projectKind = null,
  publicSlug = "",
  endpoint = CLOUD_ENDPOINT,
  auth = "oauth",
} = {}) {
  const url = normalizeMcpEndpoint(endpoint);
  const { safeName, safeSlug, kindLabel, prefix, hasProject } = resolveProjectContext({
    projectName,
    projectKind,
    publicSlug,
  });
  if (auth === "api-key") {
    const target = hasProject
      ? `inspect my ${kindLabel} "${safeName}" (/${prefix}/${safeSlug}) as a draft and ask before publishing or deleting.`
      : "ask what form or waitlist to work on. Keep changes as drafts and ask before publishing or deleting.";
    return `Using my connected Waitlyze MCP server at ${url} (guide: https://waitlyze.com/docs/api/mcp), ${target}`;
  }
  const finalParagraph = hasProject
    ? `Once connected, inspect my ${kindLabel} "${safeName}" (/${prefix}/${safeSlug}) as a draft and ask before publishing or deleting.`
    : "Once connected, ask what form or waitlist to work on. Keep changes as drafts and ask before publishing or deleting.";

  return `Connect to my Waitlyze MCP server at ${url} using OAuth (guide: https://waitlyze.com/docs/api/mcp). ${finalParagraph}`;
}

export function getMcpClientConfigs({ endpoint = CLOUD_ENDPOINT, auth = "oauth", apiKey } = {}) {
  const url = normalizeMcpEndpoint(endpoint);
  const shellUrl = shellQuote(url);
  const useApiKey = auth === "api-key";
  const token = isValidMcpApiKey(apiKey) ? apiKey : DEFAULT_TOKEN_HINT;
  const headers = useApiKey ? { Authorization: `Bearer ${token}` } : null;
  const server = { url, ...(headers ? { headers } : {}) };
  const json = (value) => JSON.stringify(value, null, 2);
  return [
    {
      id: "cursor",
      name: "Cursor",
      iconSrc: "/assets/icons/cursor.svg",
      type: "json",
      language: "json",
      setupHint: "Paste in ~/.cursor/mcp.json",
      snippet: json({ mcpServers: { waitlyze: server } }),
    },
    {
      id: "claude",
      name: "Claude Code",
      iconSrc: "/assets/icons/claude.svg",
      type: "cli",
      language: "bash",
      setupHint: "Run in terminal",
      command: useApiKey
        ? `claude mcp add --transport http waitlyze ${shellUrl} --header ${shellQuote(`Authorization: Bearer ${token}`)}`
        : `claude mcp add --transport http waitlyze ${shellUrl}`,
    },
    useApiKey
      ? {
          id: "codex",
          name: "Codex",
          iconSrc: "/assets/icons/codex.svg",
          type: "toml",
          language: "toml",
          setupHint: "Paste in ~/.codex/config.toml",
          snippet: `[mcp_servers.waitlyze]\nurl = ${JSON.stringify(url)}\nhttp_headers = { "Authorization" = ${JSON.stringify(`Bearer ${token}`)} }`,
        }
      : {
          id: "codex",
          name: "Codex",
          iconSrc: "/assets/icons/codex.svg",
          type: "cli",
          language: "bash",
          setupHint: "Run in terminal",
          command: `codex mcp add waitlyze --url ${shellUrl}`,
        },
    {
      id: "vscode",
      name: "VS Code",
      iconSrc: "/assets/icons/vscode.svg",
      type: "json",
      language: "json",
      setupHint: useApiKey
        ? "Paste in .vscode/mcp.json (add to .gitignore)"
        : "Paste in .vscode/mcp.json",
      snippet: json({ servers: { waitlyze: { type: "http", ...server } } }),
    },
    {
      id: "opencode",
      name: "OpenCode",
      iconSrc: "/assets/icons/opencode.svg",
      type: "json",
      language: "json",
      setupHint: "Paste in ~/.config/opencode/opencode.json",
      snippet: json({
        $schema: "https://opencode.ai/config.json",
        mcp: {
          waitlyze: {
            type: "remote",
            ...(useApiKey ? { oauth: false } : {}),
            ...server,
          },
        },
      }),
    },
  ];
}

export const MCP_CLIENT_CONFIGS = getMcpClientConfigs();
