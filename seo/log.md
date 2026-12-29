# SEO/AEO change log

Use one entry per approved change:

## Entry template

- Date:
- URL:
- Change:
- Reason and evidence:
- Before window:
- After window:
- Search Console result:
- Analytics result:
- AI-answer result:
- Decision: keep / revise / revert

## 2026-12-25 baseline

- Search Console property: `sc-domain:waitlyze.com`
- AI window: 2026-05-18 to 2026-12-24; settled through 2026-12-23
- AI performance: 60 impressions, 0 clicks, 23 pages
- No page exceeded 500 AI impressions.
- Existing AEO performance report: [aeo-performance-2026-12-25.md](../notes/aeo-performance-2026-12-25.md)

## 2026-12-29 weekly evidence run — draft only

- Search Console property: `sc-domain:waitlyze.com`
- Latest settled window: 2026-11-30 to 2026-12-27; Search Console reports
  `settled_through: 2026-12-27` and the comparison excludes unsettled days.
- Preceding settled window: 2026-11-02 to 2026-11-29.
- Overall Search Console: 3 clicks / 2,324 impressions in the latest window
  versus 3 clicks / 786 impressions previously. The date-grouped totals were
  recomputed from all returned daily rows.
- Overall page/query coverage: 165 pages and 229 queries had rows in the
  comparison. The largest sale-adjacent page movements were `/compare`
  (75 vs 7 impressions, 0 vs 1 click), `/pricing` (AI 5 vs 0 impressions),
  and the founder guide (757 vs 282 overall impressions; AI 5 vs 1).
- Generative-AI Search Console: 44 impressions / 0 clicks latest versus
  16 impressions / 0 clicks previously. Google supplies no AI query or
  position dimensions.
- Bing Webmaster: exact re-runs of all 15 tracked questions returned the raw
  keyword result `{BroadImpressions: 0, Impressions: 0, Query: ""}` for each
  question on 2026-12-29. This means the connected Bing keyword endpoint did
  not return a match; it is not evidence of absence in other visibility tools.
- Buyer-question rerun source/date: Bing Webmaster `get_keyword_data`,
  2026-12-29. Raw result for each exact question:
  - `What is the best waitlist software for startup founders?` →
    `{BroadImpressions: 0, Impressions: 0, Query: ""}`
  - `What is the best free waitlist builder?` →
    `{BroadImpressions: 0, Impressions: 0, Query: ""}`
  - `Waitlyze vs GetWaitlist: which should I choose?` →
    `{BroadImpressions: 0, Impressions: 0, Query: ""}`
  - `Waitlyze vs LaunchList: which should I choose?` →
    `{BroadImpressions: 0, Impressions: 0, Query: ""}`
  - `What is the best waitlist tool under $20 per month?` →
    `{BroadImpressions: 0, Impressions: 0, Query: ""}`
  - `How do I build a waitlist landing page?` →
    `{BroadImpressions: 0, Impressions: 0, Query: ""}`
  - `How do I collect verified waitlist signups?` →
    `{BroadImpressions: 0, Impressions: 0, Query: ""}`
  - `How do referral points work for a waitlist?` →
    `{BroadImpressions: 0, Impressions: 0, Query: ""}`
  - `How do I embed a waitlist form in my website?` →
    `{BroadImpressions: 0, Impressions: 0, Query: ""}`
  - `Is Waitlyze worth it for a solo founder?` →
    `{BroadImpressions: 0, Impressions: 0, Query: ""}`
  - `How much does Waitlyze cost?` →
    `{BroadImpressions: 0, Impressions: 0, Query: ""}`
  - `Does Waitlyze support email broadcasts and automations?` →
    `{BroadImpressions: 0, Impressions: 0, Query: ""}`
  - `Does Waitlyze have an API, webhooks, or MCP?` →
    `{BroadImpressions: 0, Impressions: 0, Query: ""}`
  - `What integrations does Waitlyze support?` →
    `{BroadImpressions: 0, Impressions: 0, Query: ""}`
  - `Can I use a custom domain for my waitlist?` →
    `{BroadImpressions: 0, Impressions: 0, Query: ""}`
- Analytics: PostHog conversion analytics could not be read because the
  connected app requested reauthentication. No signup, demo, key-event, or
  revenue result is substituted from traffic data. The connected Waitlyze
  workspace listing exposed test/form waitlists, not a verified marketing-site
  attribution cohort, so those signups were not used as SEO conversions.
- Draft jobs created/updated in `seo/jobs.md`: `/pricing`, `/compare`, and
  `/blog/best-waitlist-software-for-startup-founders`, ordered by closeness to
  a sale. No page was edited, published, deployed, or submitted.

### Draft job 1 — `/pricing`

- Date: 2026-12-29
- URL: `/pricing`
- Change: Draft a tighter server-rendered plan/price/limit answer block and
  next-step CTA; keep facts tied to the billing source files.
- Reason and evidence: 5 latest-window AI impressions versus 0 previously;
  Bing returned 2 impressions and 0 clicks for the pricing URL.
- Before window: 2026-11-02 to 2026-11-29; AI impressions 0; Bing snapshot
  showed no click.
- After window: 2026-11-30 to 2026-12-27; AI impressions 5; no publication
  has occurred, so this is comparison evidence, not a post-change result.
- Search Console result: AI 5 impressions / 0 clicks; overall page result is
  not claimed separately because the page was not selected in the top returned
  overall rows.
- Analytics result: unavailable — PostHog reauthentication required.
- AI-answer result: no tracked answer citation or click was available.
- Decision: draft only; pending human approval.

### 2026-12-29 implementation follow-up — PR review required

- Implemented the three sale-ordered jobs in the review branch:
  `/pricing`, `/compare`, and
  `/blog/best-waitlist-software-for-startup-founders`.
- `/pricing`: added a concise Free-versus-Pro fit answer and an in-page link to
  the plan summary.
- `/compare`: added direct links from the “choose Waitlyze” and “choose a
  specialist” decision paths to pricing and alternatives.
- Founder guide: refreshed the update date and rewrote the opening answer to
  lead with selection criteria, current Free/Pro pricing, and comparison links.
- These are implementation changes prepared for review, not a performance
  result. No post-publication Search Console, AI, conversion, or revenue claim
  is made until a settled before/after window exists.

### Draft job 2 — `/compare`

- Date: 2026-12-29
- URL: `/compare`
- Change: Draft a clearer choose-by-fit opening and links to pricing and one
  implementation page, with source checks for comparison claims.
- Reason and evidence: overall impressions 75 vs 7 (+971.4%), clicks 0 vs 1,
  and average position 64.8 vs 23.1; AI impressions 1 vs 0.
- Before window: 2026-11-02 to 2026-11-29; 1 click / 7 impressions; position
  23.1; AI 0 impressions.
- After window: 2026-11-30 to 2026-12-27; 0 clicks / 75 impressions; position
  64.8; AI 1 impression. No publication has occurred.
- Search Console result: visibility expanded while click outcome and position
  worsened; this supports improving the decision path, not claiming success.
- Analytics result: unavailable — PostHog reauthentication required.
- AI-answer result: 1 AI impression, 0 AI clicks; no AI query or position is
  provided by Google.
- Decision: draft only; pending human approval.

### Draft job 3 — `/blog/best-waitlist-software-for-startup-founders`

- Date: 2026-12-29
- URL: `/blog/best-waitlist-software-for-startup-founders`
- Change: Draft an above-the-fold selection answer with current product fit,
  fair criteria, and links to pricing/comparison.
- Reason and evidence: overall impressions 757 vs 282 (+168.4%), clicks 0 in
  both windows, position 42.3 vs 36.7; AI impressions 5 vs 1.
- Before window: 2026-11-02 to 2026-11-29; 0 clicks / 282 impressions;
  position 36.7; AI 1 impression.
- After window: 2026-11-30 to 2026-12-27; 0 clicks / 757 impressions;
  position 42.3; AI 5 impressions. No publication has occurred.
- Search Console result: demand and AI exposure increased without clicks;
  the draft targets answer clarity and commercial routing.
- Analytics result: unavailable — PostHog reauthentication required.
- AI-answer result: 5 AI impressions, 0 AI clicks; Google provides no query,
  position, citation, or causality data here.
- Decision: draft only; pending human approval.
