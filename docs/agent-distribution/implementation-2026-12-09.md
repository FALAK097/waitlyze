# Waitlyze agent distribution improvements — December 9, 2026

## What was applied

The user supplied Nevo David's full article about distributing an agent-ready product through app directories. This pass applies the useful connection and packaging ideas to Waitlyze. Postiz was not opened, used, connected, or signed up for. A connected tool and available-plugin search found no Nevo's Brain integration; the pasted article is the actual source used. Its revenue, trial volume, ranking mechanism, preview availability, and provider acceptance claims are not independently verified or presented as Waitlyze results.

Waitlyze already implements a Streamable HTTP MCP server, OAuth discovery, dynamic client registration, scoped API keys, consent, an agent skill, and several discovery endpoints. Existing code has read/write scopes and account-based authorization. These were preserved rather than replaced by a new authentication layer.

## Implemented changes

- **OAuth-first setup:** Cursor, VS Code, and OpenCode examples now omit API-key headers by default. A deliberate fallback adds a placeholder for JSON clients. Claude Code and Codex commands retain their browser-authorization flow. The UI never asks for a real token. CLI endpoint arguments are shell-quoted, and the skill includes an explicit HTTP transport example for Claude Code and points other clients to their own setup examples. The served discovery skill stays byte-for-byte aligned with the root skill, checked before packaging.
- **Direct self-hosted connections:** The docs generator accepts an instance origin or `/mcp` endpoint, produces all five clients' examples, and disables copying invalid input. It accepts remote HTTPS and local-development HTTP, and rejects credentials, query strings, fragments, and unrelated paths. It makes no request to the entered instance and persists no instance URL. The widget is masked in session recordings; copy events contain no URL or credentials.
- **Useful provider entry points:** The homepage connection dialog has ChatGPT, Claude, and coding-agent options. A provider goes to its configured published listing when available, and otherwise to the setup guide. The previous generic ChatGPT directory link no longer promises a Waitlyze install. The existing Claude listing environment variable is now used. The local UI exposes a configured Claude connector deep link; it was not opened or treated as proof of public directory approval.
- **Honest measurement:** Configuration-copy events record client, cloud/self-hosted mode, and authentication mode. A copy or directory click is not classified as an install, OAuth approval, trial, or activated customer. No new event contains an instance hostname or key.
- **Current submission facts:** Corrected the submission manifest's old 100-signup limit. It now describes the first 500 visible/exportable signups with continued collection, Free email tools through the customer's sender, current Pro pricing, and customer-owned reward fulfillment. Added OAuth discovery and setup references.
- **Repeatable packages:** `scripts/package-agent-distribution.mjs` generates the existing OpenAI upload, a Claude Code local marketplace/plugin with HTTP MCP and a skill, and a standalone skill ZIP from the canonical root `SKILL.md`. It checks release-version alignment and refuses to reuse an existing output directory. No credentials or production account files are copied.

The Claude package structure was checked against Anthropic's public `claude-code` plugin README, its `skills` marketplace example, and the official plugin repository's Linear HTTP MCP example. The generated package has not been installed in a live Claude account or accepted by an official directory. Direct Claude documentation requests returned HTTP 403; the public official repository examples were available.

## Reviewable packages

The packages are generated locally rather than committed as binary artifacts:

- `waitlyze-openai-1.0.3.zip`
- `waitlyze-claude-1.0.3.zip`
- `waitlyze-skill-1.0.3.zip`
- `server.json` and `submission-manifest.json`

Rebuild into a new output directory:

```sh
node scripts/package-agent-distribution.mjs /tmp/waitlyze-agent-release-review
```

The packager requires the system `zip` utility. For the Claude Code package, extract the ZIP, add the extracted directory as a local marketplace with `/plugin marketplace add /absolute/path/to/extracted-directory`, then select `waitlyze@waitlyze-agents` in the client's plugin install flow. Authorize only when ready to connect an account. The standalone skill is separate from installing the remote MCP connector.

OpenAI review still uses the existing private review-account instructions in `notes/chatgpt-plugin-submission.md`. Credentials and review videos belong in the provider's private review fields, never in these public packages. A generated package does not establish directory approval.

## Registry drift and live-check limits

A read-only request to the public MCP Registry's latest-version endpoint returned **0.13.0** for `io.github.FALAK097/waitlyze`, with the correct remote endpoint. The repository and prepared descriptor are **1.0.3**. Review and publish the current descriptor under the existing verified identity; no registry write was attempted.

Read-only production requests to Waitlyze's protected-resource metadata, authorization-server metadata, and server card returned HTTP 403 from this environment. The response was plain text `error code: 1010` with an Envoy server header. This does not prove that OAuth is broken for users, and no fingerprint, network-path, or protection changes were attempted. Local checks cannot replace a real provider OAuth review in production.

## Prioritized channel queue

See [the machine-readable channel queue](channel-queue.json). It keeps prepared, recorded-live, public-listing-unverified, and intake-unverified states distinct.

1. Finish the existing ChatGPT review, validate Claude's production OAuth flow, and refresh the MCP Registry version. Use actual approved listing URLs in the existing environment variables.
2. Review the generated Claude plugin and skill, then pursue maintained MCP/skill lists and relevant toolkit directories using their current contribution rules. Refresh existing registry listings before creating new ones.
3. Verify Perplexity, Grok, Gemini, and the article's smaller named services before applying. Their identities, admission requirements, and current submission routes are not established by the article alone. No names were converted into guessed domains or emails.
4. Treat HubSpot and Canva as separate product integrations with their own workflows, scopes, review requirements, and UI constraints. A working MCP server is a useful foundation, not proof that one package works in every store.

The existing Composio and HubSpot connections are outbound Waitlyze integrations. They are not evidence that Waitlyze has been published as a Composio toolkit or HubSpot marketplace app.

## Self-hosting and ranking

The implemented self-hosted path connects the assistant directly to the owner's installation. It removes setup friction without requiring an additional Cloud account or copying the instance key into Cloud.

The article's Cloud relay is a different architecture: it would introduce cross-instance credential storage, routing, OAuth resource mapping, and operational responsibilities. It was not added as a shortcut to increase a claimed install count. Provider ranking formulas were not verified, so no rank improvement is promised or manufactured.

Use legitimate connected-account and activation outcomes where the provider exposes them. Keep anonymous page visits, setup copies, completed authorization, first successful read, first useful action, trial, and paid conversion separate. Do not auto-enroll self-hosters, generate artificial installs, or expose subscriber information to obtain distribution.

## Remaining external work

No directory account was created, no app was submitted, no email or DM was sent, no review terms were accepted, and no production deployment or registry publication occurred. No recurring task was scheduled from the article's suggestions. The channel queue and prepared packages make those next actions concrete and reviewable.

## Validation

- `pnpm check` passed, including Oxlint and Oxfmt.
- Full Vale check passed across all 90 content files with zero errors. The MCP guide's previously reported capitalization issue was corrected without changing the endpoint.
- Final production build passed and generated 402 pages after the first attempt was killed with exit 137. The retry stopped the local dev server and used a 3 GiB Node heap limit. Existing Cloudflare binding, CSS highlight, Prisma tracing, and local SQLite native-binding warnings remain; authenticated OAuth/account behavior was not verified.
- In the live dev UI, verified the OAuth default, self-hosted endpoint generation, API-key placeholder fallback, and disabled copying for credential-bearing query URLs. Verified that the homepage exposes ChatGPT setup, the configured Claude link, and OAuth-first coding-agent examples.
- Direct configuration checks covered all five clients, valid local/HTTPS endpoints, rejection of credentials/query strings/fragments/unrelated paths, and parseable JSON examples. No real key was used and no self-hosted endpoint was contacted.
- All three ZIPs passed archive integrity and JSON parsing checks. The Claude skill matches the canonical `SKILL.md` byte for byte; no `.env` or `node_modules` content is included. Submission-copy length limits and all 15 channel records passed checks.
- `git diff --check` and the packager's syntax check passed. No unit-test files were added, following `AGENTS.md`.

## Source examples

- [Anthropic plugin structure](https://raw.githubusercontent.com/anthropics/claude-code/main/plugins/README.md)
- [Anthropic skill marketplace example](https://raw.githubusercontent.com/anthropics/skills/main/.claude-plugin/marketplace.json)
- [Official HTTP MCP plugin example](https://raw.githubusercontent.com/anthropics/claude-plugins-official/main/external_plugins/linear/.mcp.json)
- [Official plugin metadata example](https://raw.githubusercontent.com/anthropics/claude-plugins-official/main/external_plugins/linear/.claude-plugin/plugin.json)
