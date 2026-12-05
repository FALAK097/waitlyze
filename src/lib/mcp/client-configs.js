export const MCP_CLIENT_CONFIGS = [
  {
    id: "cursor",
    name: "Cursor",
    iconSrc: "/assets/icons/cursor.svg",
    type: "json",
    language: "json",
    snippet: JSON.stringify(
      {
        mcpServers: {
          waitlyze: {
            url: "https://waitlyze.com/mcp",
            headers: { Authorization: "Bearer wl2_YOUR_API_KEY" },
          },
        },
      },
      null,
      2,
    ),
  },
  {
    id: "claude",
    name: "Claude Code",
    iconSrc: "/assets/icons/claude.svg",
    type: "cli",
    language: "bash",
    command: "claude mcp add --transport http waitlyze https://waitlyze.com/mcp",
  },
  {
    id: "codex",
    name: "Codex",
    iconSrc: "/assets/icons/codex.svg",
    type: "cli",
    language: "bash",
    command: "codex mcp add waitlyze --url https://waitlyze.com/mcp",
  },
  {
    id: "vscode",
    name: "VS Code",
    iconSrc: "/assets/icons/vscode.svg",
    type: "json",
    language: "json",
    snippet: JSON.stringify(
      {
        servers: {
          waitlyze: {
            type: "http",
            url: "https://waitlyze.com/mcp",
            headers: { Authorization: "Bearer wl2_YOUR_API_KEY" },
          },
        },
      },
      null,
      2,
    ),
  },
  {
    id: "opencode",
    name: "OpenCode",
    iconSrc: "/assets/icons/opencode.svg",
    type: "json",
    language: "json",
    snippet: JSON.stringify(
      {
        $schema: "https://opencode.ai/config.json",
        mcp: {
          waitlyze: {
            type: "remote",
            url: "https://waitlyze.com/mcp",
            headers: { Authorization: "Bearer wl2_YOUR_API_KEY" },
          },
        },
      },
      null,
      2,
    ),
  },
];
