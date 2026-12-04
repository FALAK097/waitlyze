# Production monitoring

Public status: https://status.waitlyze.com (Better Stack, hosted outside the app).

## Alerts and ownership

- PostHog project: `517033` (US). Browser boundaries, Next request errors,
  handled API/MCP failures, raw Worker errors, email queue retries, and exhausted
  outbox deliveries report exceptions. Expected validation/authentication failures
  do not create incidents.
- New PostHog issues are assigned to Falak (user `119556`). Assignment notifications
  and the weekly error digest are enabled on that account (`falakgala09@gmail.com`).
- The GitHub destination creates assigned issues in `FALAK097/waitlyze` and mentions
  `FALAK097` on reopened/spiking issues, reusing a matching issue when found. Its
  source is recorded in `observability-github.hog`. Changes to that file must also be
  applied to the PostHog destination; it is not deployed by the app build.
- New/reopened alerts accept production events only. Spike events have no originating
  environment property, so their scope is the whole PostHog project.
- Exception ingestion is capped at 100/hour across the project (at most 74,400 in
  a 31-day month, below its 100,000 free allowance). Events above the cap are dropped.
  Spike detection: 10 events in five minutes, 3× baseline, 30-minute snooze.
- Better Stack sends email to the team immediately, including
  `galafalak09@gmail.com`. Phone/SMS/push and paid incident integrations are disabled.
  No payment method or paid subscription is required for this setup. Providers can
  change their free plans; there is no contractual lifetime-free guarantee.

## What is checked

Checks run every three minutes from Better Stack's regions, with TLS validation:

| Component                  | Check                                                                         |
| -------------------------- | ----------------------------------------------------------------------------- |
| Website & dashboard        | Public homepage availability; does not prove a logged-in workflow             |
| Database                   | `/api/health`, a live D1 query                                                |
| REST API                   | `/api/v1/health`, route execution and D1 readiness                            |
| MCP server                 | `POST /mcp` JSON-RPC `ping`, requiring a successful result                    |
| Authentication             | OAuth authorization-server metadata availability                              |
| Email & webhooks           | `/api/health?component=outbox`, pending/processing jobs older than 45 minutes |
| Assets                     | `https://assets.waitlyze.com/__health`, a live R2 binding read                |
| Background delivery worker | Successful outbox heartbeat every 15 minutes, with 20 minutes of grace        |

Readiness probes do not create customer data, send email, or disclose queue contents.
An unhealthy dependency returns 503; readiness responses are not cached. The heartbeat
is sent only after all outbox drains finish and no delivery exhausts its retries.
A missing heartbeat detects a stopped dispatcher even when its queues are empty.
Individual customer provider rejections are reported as exceptions; uptime checks do
not prove delivery to an inbox, payment settlement, or every authenticated operation.

## Deployment and source maps

`POSTHOG_API_KEY` is a build-only encrypted Cloudflare Builds secret, scoped to
this project's `error_tracking:write` permission. The Next config uploads source maps
privately through `@posthog/nextjs-config` and removes them after upload. Local/CI
builds without that key remain supported. Never expose it as `NEXT_PUBLIC_*`.

`OUTBOX_HEARTBEAT_URL` is a Worker secret. Never commit it: possession allows a caller
to make the dispatcher appear healthy. Its failure must not retry sent customer mail.

Pushes to `main` use the existing automatic Cloudflare build/deploy pipeline. Do not
perform an additional manual deployment after the push. Confirm the deployed head,
health endpoints, monitors, and receipt of the next real heartbeat afterward.

PostHog ingestion failures are logged without throwing into customer requests.
Independent Better Stack availability/heartbeat alerts continue when the app fails;
exception capture itself still depends on PostHog being reachable. Browser extensions
may block client telemetry, so server capture and external checks are also necessary.
