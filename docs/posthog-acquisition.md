# Measuring Waitlyze acquisition

Waitlyze's own product analytics use PostHog. Customer waitlist analytics are separate and use stored impressions and signup records.

## Production acquisition funnel

Use an ordered person funnel with these existing events:

1. `marketing:page_viewed`, filtered to event `$host = waitlyze.com`.
2. `marketing:signup_completed`.
3. `waitlist:published`, optionally filtered to `is_first_publish = true` when measuring a first launch recorded through the UI.

The publish event is emitted only by the UI server action. REST API and MCP publishes call the shared publication service without emitting this event. If the first publish happens through the API or MCP, a later UI republish has `is_first_publish = false` and is excluded by the first-publish filter. This funnel therefore measures recorded UI publishes, not all product launches or all AI-assisted launches.

Keep the configured test-account exclusions enabled. State the date range, time zone and conversion window with every result. Recent visitors need the full conversion window before comparing cohorts.

Browser and server business events carry `environment`, taken from `NODE_ENV`. For events collected after the server tagging change, filter every step to `environment = production` in addition to the production landing host. Event callers cannot override the server's environment tag. `next start` and preview deployments can also run in production mode: this tag describes runtime mode, not a verified deployment identity. Keep preview traffic in a separate PostHog project when possible.

Historical server events lack this property. Applying the new environment filter to historical data drops those events; it does not correct or backfill them. Keep historical reports separate from the fully tagged baseline.

## AI discovery and referrals

On the marketing entry step, `ai_source` identifies supported AI referring domains or explicit UTM sources. `first_ai_source` and `first_ai_landing_path` record the first observed AI touch on the browser; they are event super properties, not guaranteed person properties or proof of the first-ever visit. Docs visits are included in marketing acquisition.

Filter the entry event to the AI source when measuring downstream signup and first publish. Do not require `ai_source` on server events: identity matching connects the funnel steps. Missing source values remain unattributed. Copied links, app browsers and blockers can lose attribution; ordinary Google referrals do not establish an AI Overview click.

Referring-domain pageview totals include repeat pageviews and internal navigation. They are not distinct visitors or sessions. A zero in an ordered funnel does not mean the product had no signups or publishes outside that funnel.

## Verification

Inspect event taxonomy and property values before constructing reports. Confirm browser-to-authenticated identity continuity and event delivery before diagnosing conversion drop-off. Verify new tags with genuine activity or intercepted local captures; never inject fake AI conversions into production analytics.
