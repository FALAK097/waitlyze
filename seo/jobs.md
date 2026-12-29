# AEO jobs

Each job is draft-only until a human approves it. Each job has one URL, direct
evidence, a proposed draft, and a success check. Jobs are sorted by closeness
to a sale, not by traffic volume.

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

## 2026-12-29 implementation queue — PR review required

These three jobs are ordered by closeness to a sale. The implementation is now
prepared in the review PR; deployment and publication remain behind human
review. No production data or external listings were mutated.

### Draft job 1 — make the pricing page the clearest purchase answer

- URL: `/pricing`
- Evidence: Google generative-AI impressions rose from 0 to 5 in the latest
  settled 28-day window. Bing also recorded 2 impressions for `/pricing` in
  its connected result, with 0 clicks. The page has transactional intent and
  the repository confirms the current source-of-truth prices are Free `$0`,
  Pro `$15/month`, and Pro `$119/year` in `src/lib/billing/pricing.mjs`.
- Implemented: tightened the first server-rendered answer block so it states the two
  plans, prices, principal limits, billing period, and the signup/upgrade next
  step in one compact section. The new summary links to the plan table. Every
  limit remains aligned with
  `src/lib/billing/plans.mjs` and retain the “Pricing last reviewed” date.
- Success: after approval and publication, compare settled Search Console
  commercial/pricing impressions, clicks, and CTR for this URL over 28 days;
  compare signup, demo, key-event, and revenue outcomes for the same window.
  Re-run the 15 tracked buyer questions. Do not count AI impressions as clicks
  or revenue.

### Draft job 2 — improve the comparison page's decision path

- URL: `/compare`
- Evidence: overall Search Console impressions increased from 7 to 75
  (+971.4%), but clicks fell from 1 to 0 and average position moved from 23.1
  to 64.8. Google generative-AI impressions were 0 before and 1 in the latest
  window. The page already contains a “Which waitlist platform should you
  choose?” section, pricing/features tables, and links to alternatives and the
  founder guide.
- Implemented: put a concise “who should choose Waitlyze / who should choose a
  specialist” answer immediately before the comparison table; link each
  decision path to `/pricing` and the focused alternatives guides. Re-check
  every competitor price and feature claim against its source before approval;
  mark any unsupported claim `[NEEDS FACT]` rather than filling the gap.
- Success: compare settled `/compare` impressions, clicks, CTR, and position
  for 28 days before and after publication, then compare assisted signup,
  demo, key-event, and revenue outcomes. Re-run the buyer questions covering
  best tools, GetWaitlist, LaunchList, and the under-$20 choice.

### Draft job 3 — strengthen the founder software guide's above-the-fold answer

- URL: `/blog/best-waitlist-software-for-startup-founders`
- Evidence: overall Search Console impressions increased from 282 to 757
  (+168.4%), with clicks remaining 0 and average position moving from 36.7 to
  42.3. Google generative-AI impressions increased from 1 to 5, with 0 AI
  clicks. This is the highest-volume page in the current buyer-topic cluster.
- Implemented: made the opening answer state the selection criteria, Waitlyze’s
  current Free/Pro fit, and a fair comparison path within the first 80 words
  or sections. It links to `/pricing` and `/compare`; it uses only repository-backed
  product facts and label unknown proof `[NEEDS FACT]`.
- Success: compare settled Search Console impressions, clicks, CTR, and
  position for 28 days before and after publication, with AI impressions
  reported separately. Compare signup, demo, key-event, and revenue outcomes
  for the same page/window, then re-run all 15 tracked buyer questions.

## Evidence rule

Delete a job when it has no URL, number, or direct repository fact behind it.
Google’s generative-AI report does not provide AI queries, positions, or
causality; do not infer those dimensions.
