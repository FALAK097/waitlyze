---
name: waitlyze
description: Connect an AI coding agent to Waitlyze to manage forms, waitlists, referrals, responses, broadcasts, and analytics through its MCP server.
---

# Waitlyze MCP

Use the Waitlyze MCP server when the user asks to inspect or manage a Waitlyze workspace, form, or waitlist.

## Connect

For Claude Code, add this remote HTTP server to its MCP configuration. For other clients, use the [client-specific connection examples](https://waitlyze.com/docs/api/mcp):

```json
{
  "mcpServers": {
    "waitlyze": {
      "type": "http",
      "url": "https://waitlyze.com/mcp"
    }
  }
}
```

The server supports OAuth sign-in and Waitlyze API keys. Follow the MCP client's sign-in flow; never ask the user to paste a token into chat. Unauthenticated clients can inspect server capabilities, but tool execution requires authentication and the appropriate account permissions.

For a self-hosted installation, replace `https://waitlyze.com/mcp` with that installation's HTTPS `/mcp` endpoint. Connect directly and authorize against the instance; a Cloud account or Cloud API key does not grant access to another installation. Do not route requests or credentials through an unrequested proxy. The connection generator in the documentation supports custom instance URLs without collecting a real API key.

## Use safely

- List available tools and read their input schemas before calling them.
- Confirm the target workspace and project (waitlist or form) when more than one is available.
- Treat respondent and subscriber data as private. Return only the fields needed for the user's request.
- Confirm before sending broadcasts, changing a published form or waitlist, or performing bulk response changes.
- Use analytics, Form Insights, and referral tools for reporting; do not invent results or claim that a reward was delivered unless the server confirms it.

See [MCP connection and tool documentation](https://waitlyze.com/docs/api/mcp) for the current capabilities and setup details.
