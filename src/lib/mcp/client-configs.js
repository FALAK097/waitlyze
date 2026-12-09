const CLOUD_ENDPOINT = "https://waitlyze.com/mcp";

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

export function getMcpClientConfigs({ endpoint = CLOUD_ENDPOINT, auth = "oauth" } = {}) {
  const url = normalizeMcpEndpoint(endpoint);
  const shellUrl = "'" + url.replaceAll("'", "'\"'\"'") + "'";
  const headers = auth === "api-key" ? { Authorization: "Bearer wl2_YOUR_API_KEY" } : null;
  const server = { url, ...(headers ? { headers } : {}) };
  const json = (value) => JSON.stringify(value, null, 2);
  return [
    {
      id: "cursor",
      name: "Cursor",
      iconSrc: "/assets/icons/cursor.svg",
      type: "json",
      language: "json",
      snippet: json({ mcpServers: { waitlyze: server } }),
    },
    {
      id: "claude",
      name: "Claude Code",
      iconSrc: "/assets/icons/claude.svg",
      type: "cli",
      language: "bash",
      command: `claude mcp add --transport http waitlyze ${shellUrl}`,
    },
    {
      id: "codex",
      name: "Codex",
      iconSrc: "/assets/icons/codex.svg",
      type: "cli",
      language: "bash",
      command: `codex mcp add waitlyze --url ${shellUrl}`,
    },
    {
      id: "vscode",
      name: "VS Code",
      iconSrc: "/assets/icons/vscode.svg",
      type: "json",
      language: "json",
      snippet: json({ servers: { waitlyze: { type: "http", ...server } } }),
    },
    {
      id: "opencode",
      name: "OpenCode",
      iconSrc: "/assets/icons/opencode.svg",
      type: "json",
      language: "json",
      snippet: json({
        $schema: "https://opencode.ai/config.json",
        mcp: { waitlyze: { type: "remote", ...server } },
      }),
    },
  ];
}

export const MCP_CLIENT_CONFIGS = getMcpClientConfigs();
