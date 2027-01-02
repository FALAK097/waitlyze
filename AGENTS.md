<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project conventions

- Do not write unit tests: no `*.test.*` files and no test scripts for new code. Verify with
  `oxlint`, `oxfmt --check`, and live checks against the dev server instead.
- Never run `pnpm build` locally. The production build runs in PR CI; do not spend local compute
  on a duplicate build.
- An authorized push to `main` automatically runs the production build and deployment. Do not run a
  separate manual deployment after pushing to `main` unless the user explicitly asks for one;
  verify the automatic pipeline and deployed service instead.
- Release notes in `CHANGELOG.md` (both existing and future entries) must only describe user-facing
  changes (features and fixes). Never include internal technical, infrastructure, tooling, or CI
  implementation details.

## Cloudflare Worker CPU and edge fast paths (2027-01)

Workers CPU is billed against a 30M ms/month included allowance. Keep these invariants when touching hot paths:

- **`POST /mcp` is answered in `cloudflare-worker.js` before `nextWorker.fetch`.** The Worker edge fast-paths legacy `initialize`, `ping`, `tools/list`, `prompts/list`, `resources/list`, `resources/templates/list`, `notifications/*`, plus `server/discover`, `subscriptions/listen`, unknown methods, malformed probes, and modern-header requests without a modern `_meta` envelope, using snapshots in `src/lib/mcp/edge-cache.mjs`. Do not move the fast path back inside the Next route: loading the `/mcp` route chunk in an OpenNext isolate cost ~1.2–2 s CPU per cold invocation even when the handler did no work. `tools/call`, `resources/read`, `prompts/get`, `completion/complete`, `logging/setLevel`, `resources/subscribe|unsubscribe` and authenticated `prompts|resources` lists must still reach the real handler with full auth and rate limiting.
- **Regenerate the MCP snapshot whenever tools, resources, prompts, capabilities or server metadata change:** `MCP_URL=https://waitlyze.com/mcp node scripts/generate-mcp-edge-cache.mjs`, then commit `src/lib/mcp/edge-cache.mjs` with the change. Edge `tools/list` is a static snapshot until regenerated (valid JSON-RPC, just older metadata); `tools/call` is never cached.
- **Cheap routes stay at the Worker edge** (in `cloudflare-worker.js`, only for the app host): `/api/health` and `/api/v1/health` use a cached raw D1 `SELECT 1` probe; anonymous `GET /api/auth/get-session` (no Better Auth session cookie) returns `null` with `no-store`; anonymous `GET` of OAuth well-known metadata is cached in `caches.default` keyed by Worker version. `?component=outbox` still goes through Next.
- **Outbox idle check** (`src/app/api/internal/email-outbox/route.js`): one `EXISTS` query (`hasDueOutboxWork`) returns an early zero-result response when no outbox event, scheduled broadcast, webhook delivery or inactivity reminder is due. If you add new dispatcher work types or change lock windows / event keys, update `hasDueOutboxWork` and keep the idle response shape in sync with the full response (`accepted/retried/failed/exhausted/skipped/claimed/batches`, `pendingCount`, `durationMs`, `chat`, `webhooks`).
- **Public document edge caching** (`src/lib/edge-public-page-cache.mjs`): anonymous GETs only, keyed by deployment version, 1-hour TTL matching ISR. Only add build-time/ISR public routes there; never authenticated pages, RSC requests, `.md` paths, or query variants.
- Verify with `oxlint`, `oxfmt --check`, `pnpm build:worker`, and Workers Observability `$workers.cpuTimeMs` (group by `$workers.event.path` or `$workers.event.request.headers.mcp-method`). Deploy with `git pull origin main && pnpm deploy:worker` from a clean main checkout; note that local worktrees may hold unrelated dirty work.
