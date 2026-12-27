# AEO jobs

Each job must include evidence, one page, a draft, and a success check. Keep
these jobs draft-only until a human approves the change.

## Priority 0 — Mailchimp ownership change and 2026 pricing pressure

- Evidence: Intuit agreed to sell Mailchimp to Bending Spoons for about $3.68B
  on 2026-11-19 (Reuters, Intuit IR), after Mailchimp cut its free plan to 250
  contacts / 500 sends in January 2026 and raised prices in October 2026
  (EmailOctopus timeline, ActiveCampaign). `/alternatives/mailchimp` is live
  with November 9 data.
- Draft: add a dated "What changed for Mailchimp users in 2026" block and an
  "ESP vs waitlist" decision section to `/alternatives/mailchimp`; publish
  "Mailchimp alternatives for waitlists (2026)" linking `/pricing` and
  `/alternatives/mailchimp`.
- Success: settled Search Console/Bing impressions and clicks on
  "Mailchimp alternative" and "Mailchimp price increase 2026" 28 days before vs
  after; AI-answer citations of the page for Mailchimp/waitlist questions.

## Priority 0 — GetWaitlist alternative and migration path

- Evidence: GetWaitlist closed its free tier to accounts created after
  2025-06-12, gates hiding queue counts at $50 and custom email at $250
  (QuillForms, 2026-12-10); on 2026-12-23 GitHub PR `Xiaopan-AI/harbor#26`
  migrated a waitlist from GetWaitlist to LaunchList citing
  "getwaitlist.com was unreliable." `/alternatives/getwaitlist` is live.
- Draft: add a "free plan closed / what changed" block, a cost table at 1k and
  10k signups, and an export-to-import migration section to
  `/alternatives/getwaitlist` (or a dedicated migration post).
- Success: organic signups attributed to the GetWaitlist page, CTA clicks to
  `/signup`, settled 28-day impressions/clicks on "GetWaitlist alternative" and
  "GetWaitlist free plan".

## Priority 0 — Refresh comparison pages with verified December 2026 facts

- Evidence: Waitlister shipped an AI page builder (2026-12-07), thank-you page
  layouts (2026-12-11), MCP (2026-11-15) and email automations (2026-11-01);
  Tally added MCP tools (2026-12-09) and a Perplexity connector (2026-12-15);
  LaunchList launched MCP (40 tools, every plan) and has v1/v2 pricing
  confusion; KickoffLabs now starts at $49/mo ($34 annual) for 1,000 leads/mo
  with 50 free leads and no campaign email.
- Draft: update `/alternatives/waitlister`, `/alternatives/launchlist`,
  `/alternatives/kickofflabs`, `/alternatives/typeform` and `/compare` from
  `src/lib/comparison-data.js` with a dated cost-at-10k table, new-feature rows
  and a new `RESEARCHED_ON` date after re-verifying each pricing page.
- Success: settled 28-day impressions/clicks and assisted signups on the
  refreshed pages; outbound competitor clicks as a share of clicks should fall.

## Priority 1 — Free waitlist limits index (2026)

- Evidence: 2026 free-tier terms differ sharply: Typeform 10 responses/mo;
  GetWaitlist closed; KickoffLabs 50 leads/mo without campaign email;
  LaunchList 100 contacts with noindex on Free pages; Waitlister Free lacks
  referrals and email; Tally/Youform unlimited fair use; Mailchimp 250
  contacts. Waitlyze Free shows 500 responses/mo and still collects beyond it.
- Draft: one dated, source-linked table page (for example
  `/blog/free-waitlist-software-limits-2026` or `/compare/free`) with an
  embeddable table, FAQ answers per vendor and links from `/compare` and each
  `/alternatives/*` page.
- Success: links/citations from roundups; settled impressions/clicks on "free
  waitlist software" and "is <competitor> free"; AI answers citing the table.

## Priority 1 — Waitlist MCP and AI page-builder hub

- Evidence: Tally (2026-12-09, 2026-12-15), Waitlister (2026-11-15),
  LaunchList (40 MCP tools on every plan), Typeform (Oct/Nov 2026), Youform
  (2026-12-04) and Jotform (AI Agents) all shipped MCP or AI-agent features in
  this window; Tally publishes "best AI form builders in 2027" and "best MCP
  form builders".
- Draft: make `/mcp` an indexable landing page (capabilities, clients, five
  copy-paste prompts), publish "Waitlist and form builders with MCP support
  (2026)", and update the scheduled Jan 21 `best-ai-landing-page-builders` post
  with Typeform AI Landing Pages, Youform Pages and Waitlister's December page
  builder.
- Success: MCP-related impressions/clicks, connector connects and API key
  creates, inclusion in MCP directories and roundups.

## Priority 1 — December 2026 roundup outreach

- Evidence: Keeps (2026-12-23) calls Waitlyze "the lowest price with your own
  domain", while Swapfire (2026-12-05), QuillForms (2026-12-10), Sortvio
  (2026-12-25), QuartzSpire (2026-12-07), Convika (2026-12-24), LaunchQueue and
  Mendoop omit Waitlyze and are shaping AI answers for "best waitlist
  software".
- Draft: publish a dated `/compare/facts` or `/press` sheet (pricing, free
  limits, Resend requirement, MCP/API links) and send a short sourced pitch to
  each publisher; claim/refresh G2, Capterra, GetApp and Software Advice.
- Success: at least three new listings/mentions with links, referral traffic
  and measurable brand mentions in AI answers.

## Priority 1 — strengthen the founder software guide

- Evidence: the page received 6 generative-AI impressions in the latest
  28-day window and 1,027 overall impressions in the seven-month baseline, but
  no AI clicks.
- Draft: put a concise product-selection answer, current pricing, fair
  comparison criteria, and a sourced table in the first 80 words/sections.
- Success: compare settled Search Console impressions/clicks and organic CTR
  28 days before and after publication; re-run the buyer-question set.

## Priority 2 — improve pricing as an answer page

- Evidence: `/pricing` received 5 generative-AI impressions and has
  transactional intent.
- Draft: expose every plan, limit, and billing period as plain server-rendered
  text, with the last factual update date and links to relevant product pages.
- Success: monitor branded/commercial queries, AI impressions, organic CTR, and
  signup events after a settled 28-day window.

## Priority 3 — connect the comparison cluster

- Evidence: `/compare` and `/alternatives/kickofflabs` have AI impressions;
  the repo already contains multiple alternative pages.
- Draft: add a clear “who should choose which” opening, source every factual
  comparison, and link the comparison to pricing and implementation pages.
- Success: monitor page-level impressions, clicks, assisted signup events, and
  whether tracked answers cite the page.

## Evidence rule

Delete a job when it has no link, number, or direct repository fact behind it.
Do not infer AI queries or average positions from Google’s generative-AI report;
those dimensions are not provided.

## 2026-12-27 draft queue — approval required

These are draft-only jobs. No page, code, or production data was changed by
this run. They are sorted by closeness to a sale, using the evidence in
`seo/research/weekly-aeo-2026-12-27.md`.

These windows are pre-publication baselines. After an approved job is
published, wait for a settled 28-day post-publication window and compare it
with the immediately preceding settled 28 days; do not reuse these dates as
the post-publication measurement window.

### Draft job 1 — make the pricing page answer commercial questions faster

- Page: `/pricing`
- Evidence: latest settled GSC window had 14 impressions, 0 clicks, position
  8.1, and 5 generative-AI impressions; the preceding window had 2
  impressions, 0 clicks, position 6.0, and 0 AI impressions. The page's
  source already marks pricing as reviewed on 2026-12-25. Product analytics
  and revenue data were unavailable, so no conversion impact is claimed.
- Draft: review the first viewport and FAQ answer order so the exact buyer
  questions “How much does Waitlyze cost?”, “What is included on Free versus
  Pro?”, and “Can I use a custom domain?” are answered in plain server-rendered
  text before secondary detail. Preserve the repository pricing source of
  truth and do not add unverified limits or claims.
- Success: after approval and publication, compare a settled 28-day
  post-publication window with the immediately preceding settled 28 days for
  `/pricing` impressions, clicks, CTR, AI impressions, and any available
  signup, demo, key-event, or revenue events.

### Draft job 2 — improve the founder guide's purchase path

- Page: `/blog/best-waitlist-software-for-startup-founders`
- Evidence: impressions grew 146→885 (+739, +506.2%) with clicks staying at 0;
  average position moved 36.0→41.5. AI impressions moved 0→6 with 0 AI
  clicks. The page already answers the category and under-$20 questions, but
  the latest window shows expanding visibility without a visit.
- Draft: tighten the opening selection answer and move the current
  repository-backed price/limit comparison and “who should choose which”
  criteria into the first answer block. Add a direct, context-matched link to
  `/pricing` and `/compare`; do not add competitor facts unless their cited
  source is rechecked.
- Success: after approval and publication, compare a settled 28-day
  post-publication window with the immediately preceding settled 28 days for
  page/query impressions, clicks, CTR, position, AI impressions, and available
  conversion events for the guide and its linked pricing/comparison pages.

### Draft job 3 — repair the comparison cluster's high-intent entry point

- Page: `/compare`
- Evidence: impressions grew 6→68 (+62, +1,033.3%) but clicks fell 1→0;
  average position moved 15.2→65.7. AI impressions moved 0→1 with 0 AI
  clicks. The current report also shows `/alternatives/getwaitlist` at 22
  impressions and position 24.1, while the exact tracked comparison question
  returned no Bing exact-keyword record.
- Draft: make the opening state the selection decision in one concise block,
  link the matrix to `/pricing` and the relevant alternative pages, and add a
  clearly dated “checked on” label for factual comparison rows. Keep every
  competitor claim tied to its existing source; do not turn the missing exact
  Bing record into an absence claim.
- Success: after approval and publication, compare a settled 28-day
  post-publication window with the immediately preceding settled 28 days for
  page/query impressions, clicks, CTR, position, AI impressions,
  tracked-question citation/answer results where available, and available
  assisted signup, demo, key-event, or revenue events.
