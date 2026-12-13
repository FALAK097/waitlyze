# waitlyze

Command-line interface for [Waitlyze](https://waitlyze.com) — create waitlist
signups, look up subscriber status, award custom event points, and call the
Waitlyze REST API v1 from scripts and AI agents. Zero dependencies; requires
Node 18+.

## Install

```sh
npm install -g waitlyze
```

Or run it directly:

```sh
npx waitlyze@latest --help
```

## Authentication

Create a scoped API key in your workspace at
[waitlyze.com/api-keys](https://waitlyze.com/api-keys) (free workspace, no
credit card needed). Keys look like `wl2_<keyId>_<secret>` and are scoped —
`waitlist:read`, `waitlist:write`, `workspace:read`, and more.

Pass the key per command with `--api-key`, or export it once:

```sh
export WAITLYZE_API_KEY=wl2_...
```

## Commands

```sh
# Create a signup (idempotent replay on retry)
waitlyze signup dev@example.com --waitlist <waitlistId> --ref FRIEND_CODE

# Live position, points, referrals, and verification for an email
waitlyze status dev@example.com --waitlist <waitlistId>

# Award custom event points to a verified subscriber
waitlyze points dev@example.com --event webinar-attendee --waitlist <waitlistId>

# List accessible workspaces
waitlyze workspaces

# Call any REST API v1 endpoint
waitlyze request GET /api/v1/waitlists
waitlyze request POST /api/v1/waitlists --data '{"name":"Beta launch"}'
```

## Testing against a different instance

Point the CLI at a self-hosted Waitlyze instance (the project is open source —
run it with the provided `compose.yaml`):

```sh
waitlyze --base-url http://localhost:3000 status dev@example.com --waitlist <id>
```

## Links

- [API reference](https://waitlyze.com/docs/api/reference)
- [OpenAPI specification](https://waitlyze.com/openapi.json)
- [Agent instructions](https://waitlyze.com/agent-instructions.md)
- [MCP server](https://waitlyze.com/docs/api/mcp)

## License

MIT

## Forms

Version 1.5 adds form commands. Use this checkout’s `node cli/waitlyze.mjs` while the PR is under review; npm `latest` changes only after a separate package release.

```sh
waitlyze forms list
waitlyze forms create --data '{"workspaceId":"WORKSPACE_ID","name":"Feedback","templateId":"form-customer-feedback"}'
waitlyze forms validate --data-file import.json
waitlyze forms responses FORM_ID
waitlyze forms insights FORM_ID
```

The validation file contains `format` and `source`, for example `{"format":"markdown","source":"# Feedback\n- How was your visit?"}`. Creation needs `campaigns:write`, validation and listing need `campaigns:read`, responses need `audience:read`, and insights need `analytics:read`. Workspace membership and role checks also apply.

Form page editing, publishing and pausing use the compatible `/api/v1/waitlists/{id}/...` project paths via `waitlyze request`. These paths accept both project types. `signup`, `status` and `points` remain waitlist commands. Use the form submission contract in [Form endpoints](/docs/api/forms) for respondent answers.

Keep `WAITLYZE_API_KEY` in the environment or a secret manager. `--data-file` avoids putting response data in shell history. The CLI refuses cross-origin redirects and requires HTTPS except on local loopback instances.
