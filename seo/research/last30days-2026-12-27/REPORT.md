---
title: Competitor signal report — waitlist and forms (Dec 2026)
date: 2026-12-27
tags:
  - seo
  - aeo
  - geo
  - competitor-research
  - last30days
---

# Competitor signal report — last 30 days (Nov 27 – Dec 27, 2026)

**Question:** what changed and what are people saying about every Waitlyze
competitor in the last 30 days, and what should Waitlyze do to grow and rank
higher because of it?

**Engine:** `last30days` v5.1.2 (14 local runs, saved under `raw/`) plus host
web-search supplements (`web-supplements.md`). Sources with live signal:
YouTube transcripts/comments, podcasts, Jotform's own podcast circuit, GitHub,
Techmeme/News RSS, official changelogs and Dec 2026 third-party roundups.

**Coverage limits (read before trusting a "thin" reading):**
Reddit returned HTTP 403 from this network and X/Twitter was not enabled, so
the engine returned **0 Reddit and 0 X items**; keyless web search was also
throttled. That is why host web search (including Reddit search snippets) was
used as a supplement, and why some niche brands produced more noise than
signal. Every claim below links to its source and date. "Engine" means the
local `last30days` run; "Web" means host search.

---

## TL;DR — the 10 moves that matter most

1. **Newsjack Mailchimp.** Intuit agreed to sell Mailchimp to Bending Spoons
   for ~$3.68B on **Nov 19, 2026** (closing expected early 2027), after
   Mailchimp cut its free plan to 250 contacts in January and raised prices in
   October. Refresh `/alternatives/mailchimp` and publish a dated explainer now.
2. **Attack the GetWaitlist migration path.** A public GitHub PR on **Dec 23**
   migrated a waitlist from GetWaitlist to LaunchList because "getwaitlist.com
   was unreliable"; GetWaitlist's free tier is closed to new accounts and key
   features sit at $50/$250. Refresh `/alternatives/getwaitlist` and add a
   migration section.
3. **Answer Waitlister's December shipping streak.** Waitlister shipped a new
   AI page builder (**Dec 7**), thank-you-page layouts (**Dec 11**), MCP
   (**Nov 15**) and email automations (**Nov 1**). Refresh
   `/alternatives/waitlister` with a feature-by-feature response; do not let its
   "AI page builder" narrative go unanswered.
4. **Turn the AI-agent race into a Waitlyze strength.** Tally (Dec 9, Dec 15),
   Waitlister (Nov 15), LaunchList (40 tools, every plan), Typeform (Nov),
   Youform (Dec 4) and Jotform all shipped MCP/AI-agent features this window.
   Waitlyze already has an MCP server and `SKILL.md`; publish the comparison and
   how-to pages that competitors are already ranking with.
5. **Own "AI landing page + waitlist" before the Jan 21 article ships.** Typeform
   launched AI Landing Pages (Oct 6), Youform shipped Youform Pages, and
   Waitlister rebuilt its page builder with AI (Dec 7). Add these to the Jan 21
   article and build a focused "AI waitlist page builder" comparison.
6. **Tell the honest free-plan story.** Typeform free is 10 responses/month
   (as reported by third-party trackers; confirm on Typeform's pricing page),
   GetWaitlist free is closed, KickoffLabs free turns campaign email off,
   Waitlister free has no referrals/email, LaunchList's pricing page says
   Free-plan pages ask search engines not to index them, while Tally/Youform
   offer unlimited fair-use free tiers. A
   dated "what 'free waitlist' actually means in 2026" table is a citable AEO
   asset and plays to Waitlyze's flat $15 + real free plan.
7. **Refresh the whole comparison cluster with dated facts.** LaunchList v1/v2
   still confuses publishers (250 vs 100 free contacts); KickoffLabs pricing
   moved to Starter $49/mo ($34 annual) in 2026; Tally/Viral Loops pricing
   sources conflict across sites. Add "verified Dec 27, 2026" and the changed
   rows to the alternatives/compare pages.
8. **Get Waitlyze into the December roundups that are shaping AI answers.**
   Keeps.so (Dec 23) already calls Waitlyze "the lowest price with your own
   domain." Swapfire, QuillForms, Sortvio, QuartzSpire, Convika, LaunchQueue and
   Mendoop do not mention Waitlyze; many were published this month. Send them a
   one-page sourced fact sheet.
9. **Copy the Youform social-listening loop.** The Youform founder said on a
   **Nov 30** podcast that they used F5Bot/social listening to find people
   complaining about Typeform and reply; Youform hit $18K MRR. Set up monitoring
   for "Typeform too expensive", "GetWaitlist alternative", "waitlist software"
   and answer helpfully on Reddit/HN (not spam).
10. **Make one original data asset the anchor.** With many small sites
    publishing "best waitlist tools" in December, the differentiator is
    first-party proof: a 2026 pricing/limits index (re-verified monthly), a
    Waitlyze waitlist benchmark, or the existing 20-page study turned into an
    embeddable table/CSV that roundups cite.

---

## Implemented in this pass (2026-12-27)

- **Comparison data refreshed** in `src/lib/comparison-data.js`: re-verified date
  is December 27, 2026; GetWaitlist, LaunchList, Prefinery, KickoffLabs, Viral
  Loops, Waitlister, Typeform, Jotform, Fillout, Tally, Google Forms, Youform,
  Carrd, and Mailchimp notes now include the December pricing, feature, and
  ownership changes above (including MCP/AI updates and the Mailchimp sale).
  All alternatives pages, `/compare`, `/compare/forms`, and their markdown
  routes inherit the refresh.
- **New blog posts published (dated 2026-12-27):**
  - `/blog/mailchimp-alternatives-waitlist` — Mailchimp sale, pricing changes,
    and waitlist alternatives.
  - `/blog/free-waitlist-software-limits-2026` — the source-linked 2026
    free-plan table.
  - `/blog/waitlist-mcp-server` — MCP servers and AI connectors for waitlist
    and form tools.
  - `/blog/ai-waitlist-page-builder` — Typeform, Youform, Waitlister, Jotform,
    Tally, Fillout vs Waitlyze for AI page building.
  - `/blog/getwaitlist-alternative-migration` — GetWaitlist pricing changes,
    alternatives, and migration steps.
- **Scheduled posts updated:** Jan 21 `best-ai-landing-page-builders` (added
  Typeform AI Landing Pages, Youform Pages, Waitlister's rebuilt page builder,
  and Tally's Dec 2026 MCP/Perplexity updates) and Jan 23
  `migrate-google-forms-to-waitlist` (added Google's Gemini Actionable Insights
  and question suggestions).
- **New conversion/AEO pages:** `/mcp-server` (human-readable MCP landing with
  setup, prompts, guardrails, and a sourced competitor table) and
  `/compare/facts` (a source-linked, CC BY 4.0 fact sheet for roundup editors
  and AI answers). Both have markdown routes, sitemap entries, and `llms.txt`
  links; sitemap dates and markdown `updated` dates were bumped.
- **Outreach and listening playbooks added:** `outreach-playbook.md` (15
  priority targets, pitch template, tracker) and `social-listening.md`
  (keywords, Reddit leads, reply rules, weekly rhythm).
- **Jobs added** to `seo/jobs.md` (P0 Mailchimp, P0 GetWaitlist, P0 comparison
  refresh, P1 free-limits index, P1 MCP hub, P1 roundup outreach).
- **Not done by an agent (needs a human):** sending outreach emails, claiming
  G2/Capterra/GetApp listings, publishing to production (merge to `main`), and
  measuring results in Search Console/Bing after a settled 28-day window.

---

## What changed this month — signal table

| #   | Signal (date)                                                                                                                                                               | Source                                                 | Why it matters for Waitlyze                                                                                      | First action                                                         |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| 1   | Intuit to sell Mailchimp to Bending Spoons for $3.68B (2026-11-19)                                                                                                          | Reuters, CNBC, Intuit IR                               | Customers face ownership + pricing uncertainty; "Mailchimp for waitlists" searches rise                          | Update `/alternatives/mailchimp` + explainer                         |
| 2   | Mailchimp free cut to 250 contacts/500 sends (Jan 2026) + 2026 price increase (Oct 20 report)                                                                               | EmailOctopus timeline, ActiveCampaign                  | Price-sensitive small lists look for alternatives                                                                | Add pricing-history section to the Mailchimp page                    |
| 3   | Typeform "went all-in on AI" talk; MCP research-flow tools "about to ship" (Dec 4); AI Landing Pages (Oct 6); ChatGPT/Claude workflows (Nov)                                | Typeform Talks Tech YouTube, PRNewswire                | Typeform is moving upmarket to research/workflows; founder/small-team waitlist jobs are left open                | Refresh `/alternatives/typeform`; target "Typeform too expensive"    |
| 4   | Waitlister ships AI page builder (Dec 7), thank-you layouts (Dec 11), MCP (Nov 15), email automations (Nov 1)                                                               | waitlister.me/changelog                                | Closest all-in-one content competitor just closed the "page builder" gap and is pushing agentic setup            | Feature-by-feature update to `/alternatives/waitlister`              |
| 5   | Tally adds multilingual forms + MCP tools (Dec 9), Perplexity connector (Dec 15), ChatGPT SSO (Nov 27); publishes "best AI form builders 2027" and "best MCP form builders" | tally.so/changelog, tally.so/help                      | Tally is defining the AI-form-builder + MCP narrative (and ranking for it)                                       | Publish Waitlyze's MCP/form-builder comparison                       |
| 6   | LaunchList has a 40-tool MCP server on every plan; new "AI waitlist for AI startups" page; a GitHub project moves its waitlist off GetWaitlist to LaunchList (Dec 23)       | getlaunchlist.com/features/ai-agents, github PR        | LaunchList is courting AI startups and winning switchers; v1/v2 pricing confusion persists                       | Refresh `/alternatives/launchlist`; add GetWaitlist migration page   |
| 7   | Youform hit $18K MRR; founder describes social listening for Typeform complaints; YouTube comparison videos Dec 18/22; Claude/ChatGPT shortcuts (Dec 4); AI Pages           | Kachori podcast, Youform YouTube, feedback.youform.com | Youform is executing the "Typeform alternative" wedge aggressively — the same playbook is open for waitlists     | Copy social listening; reply to "Typeform is expensive" threads      |
| 8   | Jotform CEO says ChatGPT traffic is offsetting Google traffic declines (Dec 17); Jotform pushes AI factories, a browser agent, AI Agents, and a Mailchimp partnership       | Podcast (Dec 17, Nov 30), Jotform AI Agents hub        | Confirms AEO/GEO shift; Jotform is marketing AI agents and integrations, not waitlists                           | Invest in AI-answer citations + MCP/agent pages                      |
| 9   | Google Forms gets Gemini Actionable Insights (Nov 2026 rollout), question suggestions and response summaries                                                                | Google Support, PCWorld, coverage                      | Free utility tier is getting AI-analyzed responses; "migrate Google Forms to a waitlist" stays a high-intent gap | Keep Jan 23 migration article; add AI-insights angle                 |
| 10  | KickoffLabs runs a "TL;DR in 30 seconds" Shorts series (Dec 17/18/23); pricing repositioned to $49 Starter / $34 annual, free 50 leads with no campaign emails              | KickoffLabs YouTube, QuillForms (Dec 10)               | Short-form giveaway education is working for them; their weak spot at scale is price-per-lead                    | Update `/alternatives/kickofflabs`; own "waitlist vs giveaway"       |
| 11  | Prefinery publishes its own 6-tool Dec 14 comparison; Viral Loops Trustpilot complains about billing renewal surprises                                                      | prefinery.com blog, Trustpilot                         | Niche players are now content marketers; billing friction is a churn trigger                                     | Update Prefinery/Viral Loops pages with cost-at-10k and alternatives |
| 12  | New low-cost entrants: GetWaitly ($5/mo), QueueForm ($15/$29, hard cap), Waitlistly/Lighthouse (MCP-first)                                                                  | gets listed in Dec roundups, their own sites           | Category is crowded at the bottom; differentiation must be proof, not price alone                                | Add them to a watchlist and to "best free waitlist" content          |

---

## Waitlist competitors

### Waitlister — most active shipper; primary content rival

**What changed in the window (engine + Web):**

- **Dec 11** — Thank-You Page Layouts and Fonts (4 layouts, 29 fonts; editor
  opens on Free, saving on Launch). Source:
  https://waitlister.me/changelog/thank-you-page-layouts-and-fonts
- **Dec 7** — New Page Builder: click any element to edit, drag to rearrange,
  ready-made sections, 20 new templates, and an AI assistant. Source:
  https://waitlister.me/changelog/page-builder (changelog:
  https://waitlister.me/changelog). QuillForms (Dec 10) reported the same
  rebuild and noted it "drafts and edits sections" with AI.
- **Nov 15** — MCP connector for Claude, ChatGPT, Claude Code and Codex.
  Source: https://waitlister.me/changelog/ai-apps-mcp-connector and
  https://waitlister.me/docs/mcp
- **Nov 1** — Email Automations (on join, after a delay, at points/referral
  goal). Source: https://waitlister.me/changelog/email-automations
- **Dec 8–11** — Third-party GitHub catalog PR adds a local Waitlister MCP
  server (`ilpr/waitlister-mcp`) to the Hermes plugin catalog (engine GitHub
  hit, https://github.com/NousResearch/hermes-agent/pull/166090).
- **Web** — Waitlister cross-promotes **Shruwd** (an AI-visibility tool) in its
  footer; Waitlister's `skill.md` / `openapi.json` / npm SDK / MCP registry
  presence is documented in its own content. Other tools (LaunchList, QuillForms,
  Keeps) describe it as the "all-in-one" pick: $19 Launch plan, 2,500 emails/mo,
  free 100 subscribers with no referrals or email, custom domain at $29,
  integrations/bulk import at $49, team at $129.
- **Engine:** 15 items across 4 sources, but most YouTube/HN hits were keyword
  noise; the useful new signal was the MCP catalog PR. Engine outputs:
  `raw/waitlister-raw.md` and `raw/waitlister-compact.md`.

**Waitlyze gap / angle:**

- Waitlister is now the "AI page builder + MCP + email" all-in-one story. Our
  counter is not to out-feature it; it is to be **clearer and cheaper for the
  waitlist job**: flat $15/mo with unlimited-signup economics, own domain
  included, open source, verified referrals, own Resend account, MCP. In other
  words: "Waitlister charges $29 for a custom domain and $49 for integrations;
  Waitlyze includes the launch stack at $15 with your own sender."
- Content: refresh `/alternatives/waitlister` (verified date + new page builder,
  email automations, MCP rows), then publish a single comparison-offset page
  "Waitlister AI page builder vs Waitlyze" (or a section in the existing page)
  and a "Waitlister vs Waitlyze" short-form video, because Waitlister is
  publishing weekly changelog content that earns links and AI citations.

### LaunchList — AI-startup wedge + v1/v2 confusion

**What changed in the window (engine + Web):**

- **Dec 23** — Public GitHub PR `Xiaopan-AI/harbor#26` moves a production
  waitlist from GetWaitlist to LaunchList: "getwaitlist.com was unreliable.
  LaunchList's REST API covers everything we use from it."
  (https://github.com/Xiaopan-AI/harbor/pull/26)
- **Web** — LaunchList MCP server: **40 tools, included on every plan**, with a
  daily allowance (Collect 2× Free, Launch 4×, Grow 8×); connector-directory
  listings for Claude/ChatGPT and one-line installs for coding agents
  (https://getlaunchlist.com/features/ai-agents). New page targeting AI
  startups: capacity-sized invite batches, up to 50 invites per agent call
  (https://getlaunchlist.com/waitlist-for-ai-startups).
- **Web** — Pricing page (live): Free 100 contacts; Collect $19/mo up to 10,000
  contacts (5,000 emails/mo); Launch $59; Grow $119. The cheapest paid plan is
  $9/mo at 500 contacts. Free-plan pages on LaunchList are live but carry
  noindex ("ask search engines not to index them"),
  https://getlaunchlist.com/pricing. The v1 one-time plans closed to new
  accounts (Oct 9, 2026); third-party sites still disagree on the v2 free cap
  (100 vs 250) — https://getlaunchlist.com/v1-vs-v2.
- **Engine:** 8 items across 2 sources; useful hits were the Dec 23 migration
  PR and LaunchList's first-party YouTube video **Nov 28** "Product Hunt
  Alternatives: 12 Places to Launch Your Startup (Checked)" — a long-tail
  launch-tools SEO play.

**Waitlyze gap / angle:**

- LaunchList is the best free plan for small lists (100 contacts + referrals +
  API + MCP) and is winning switchers with reliability. Waitlyze's counter:
  flat $15 at any list size, hosted page + forms + own domain included, open
  source; LaunchList's bill rises with contacts, and its pricing page says
  Free-plan pages ask search engines not to index them.
- Content: refresh `/alternatives/launchlist` with a "LaunchList v1 vs v2 in
  plain English" block + cost-at-size table (10k signups = $19 Collect;
  automations/own-domain email/branding removal = Launch $59), and add "moved
  from GetWaitlist to Waitlyze" migration steps. Include the noindex free-plan
  fact as a fair, sourced comparison point.

### GetWaitlist — reliability opening and closed free tier

**What changed in the window (engine + Web):**

- **Dec 23** — GitHub project `Xiaopan-AI/harbor#26` migrates off GetWaitlist
  to LaunchList for reliability (same PR above).
- **Web** — Free tier is closed to accounts created after **June 12, 2025**;
  new accounts get a 7-day trial and Basic at $15/mo (unlimited signups,
  referrals, API, webhooks). Advanced $50 (hiding "how many people ahead",
  Zapier); Pro $250 (custom email text/domain, analytics, team). Source:
  https://getwaitlist.com, QuillForms (Dec 10), Keeps (Dec 23), Waitlister
  guide (updated Nov 3).
- **Web (community)** — r/SaaS thread "Alert - getwaitlist.com scamming
  customers" (https://www.reddit.com/r/SaaS/comments/1v9zhfa/alert_getwaitlistcom_scamming_customers/)
  is months old and mentions a cancelled account still being billed; we could
  not open Reddit from this network, so treat as an **unverified public
  complaint**. r/BuyFromEU asks for a European, privacy-friendly alternative to
  GetWaitlist with referral tracking
  (https://www.reddit.com/r/BuyFromEU/comments/1oyp564/any_european_waitlist_tool_like/).
- **Engine:** 5 items across 2 sources; thin (1 GitHub PR + noisy YouTube).
  `raw/getwaitlist-raw.md` holds the full raw output.

**Waitlyze gap / angle:**

- Highest-intent competitor page to refresh: "GetWaitlist free plan closed",
  "$15 Basic vs Waitlyze $15 with hosted page + own domain", "GetWaitlist
  alternative for developers". Add a **migration** section: export CSV/import
  to Waitlyze, API/webhooks parity, open source/self-host option for the
  privacy-conscious European searchers. Avoid repeating the Reddit complaint as
  fact; link it as "public complaints exist" only if you must, or omit.

### KickoffLabs — giveaway education machine; expensive at scale

**What changed in the window (engine + Web):**

- **Engine:** first-party YouTube **Dec 17, Dec 18, Dec 23** — "How to choose a
  giveaway platform (TL;DR in 30 seconds)", "End your giveaway on time", "How
  to pick a giveaway winner people trust"; a review video **Dec 7** ("KickoffLabs
  Review 2026: Is It Worth It?") states: "The free plan allows for 50 leads per
  month for new users. Paid plans start at $34 per month and reach $202 per
  month." A GitHub PR **Dec 18** wires site waitlist signups into KickoffLabs
  (`Sojourn-Wise/Sojourn#1`).
  URLs: https://www.youtube.com/watch?v=Q6cRaMCVvdk,
  https://www.youtube.com/watch?v=HaLOjHg4Bl0,
  https://www.youtube.com/watch?v=rsIbt0DNj3A,
  https://www.youtube.com/watch?v=jCFDpdLuSPg
- **Web** — Pricing reported for Dec 2026: Starter $49/mo for 1,000 new leads,
  Growth $99 (5,000), Business $179 (10,000), Enterprise $289 (25,000); annual
  $34/$69/$125/$202; free 50 leads/mo with campaign emails turned off; overage
  auto-upgrades (QuillForms Dec 10; KickoffLabs own blog Oct 7). **AnyForm**
  attaches share/referral mechanics to the user's existing signup form
  (https://kickofflabs.com/blog/kickofflabs-anyform-for-leadpages/).

**Waitlyze gap / angle:**

- KickoffLabs is the strongest **contest/giveaway** tool and is investing in
  short-form content. At 10,000 leads a month it costs $179; Waitlyze stays
  $15 flat. Refresh `/alternatives/kickofflabs` with a cost-at-scale table and
  the "giveaway vs waitlist" decision. A "KickoffLabs alternative for waitlists
  (not giveaways)" comparison and a short "waitlist or giveaway?" explainer are
  the natural AEO plays. Its YouTube series also suggests a repeatable format:
  30-second answers to one question, posted frequently.

### Prefinery — enterprise launch ops, now publishing comparisons

**What changed in the window (engine + Web):**

- **Dec 14** — Prefinery published "Pre-Launch Email Signup Tools: A
  Comprehensive Comparison for 2026" comparing Waitlister, GetWaitlist,
  LaunchList, KickoffLabs, Unicorn Platform and Viral Loops
  (https://www.prefinery.com/blog/referral-programs/prelaunch-campaign/pre-launch-email-signup-tools-a-comprehensive-comparison-for-2025-2/).
  It also runs a Viral Loops alternative page.
- **Web** — Pricing: Lite $49/mo ($39 billed every 6 months) for 1,000 users;
  overage $5 per extra 1,000 users/mo; Essentials $249 (10,000 users, API,
  webhooks, branding removal, team); Pro $499; 14-day trial capped at 100 people
  (QuillForms Dec 10, Keeps Dec 23). It claims to have handled a million-person
  campaign at 1,000+ signups/minute (vendor claim).
- **Engine:** 6 items across 1 source, none relevant ("Nothing solid this
  window"). That itself is a finding: no organic YouTube/podcast/GitHub
  conversation about Prefinery in-window.

**Waitlyze gap / angle:**

- Prefinery's price ladder is its weakness in self-serve SMB: API/webhooks sit
  at $249/mo, and it has no hosted page builder. Keep `/alternatives/prefinery`
  focused on "when you outgrow $49–$249/mo launch ops" and add "Prefinery
  pricing at 10k users ($249)" to the cost table. Don't overreact to their
  comparison article; link to it only if useful (it doesn't mention Waitlyze).

### Viral Loops — referral campaigns; billing friction in public

**What changed in the window (engine + Web):**

- **Web (Trustpilot)** — Recent review complaints: Oct 29 (cancellation not
  reflected in billing portal), Oct 6 (renewal charge £108.93 after an automatic
  upgrade; refunded after complaint), Aug 25 ("Way too expensive for the
  quality of service"). Vendor responds publicly. Source:
  https://www.trustpilot.com/review/viral-loops.com — treat as review evidence,
  not proof of systematic billing issues.
- **Web** — Pricing: $49/$139/$229/$399 monthly, $35/$99/$159/$279 annual; no
  free plan (14-day trial, 10 participants); custom domain, API/webhooks at
  Plus $139; double opt-in and branding removal at Growing $229; participant
  caps across campaigns. Sources: G2 pricing (Nov 4), QuartzSpire (Dec 7),
  Keeps (Dec 23), Capterra.
- **Engine:** 31 items across 5 sources, but all keyword-collision noise
  ("viral loops" in AI posts). No relevant in-window conversation.

**Waitlyze gap / angle:**

- Viral Loops owns the "referral program after launch" story and charges for it.
  Waitlyze can target "Viral Loops alternative" and "Viral Loops pricing"
  queries with a flat-price, no-participant-cap comparison. Use the Trustpilot
  theme carefully: "if you want to avoid automatic plan upgrades and surprise
  renewals, compare caps before you commit."

### Watchlist — new entrants seen this month

| Tool                                     | Signal                                                                                                                                 | Why watch it                                                                                                   |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| **GetWaitly**                            | $5/mo Starter, built-in referrals + device-fingerprint fraud detection; publishing many comparison/benchmark pages (updated Dec 24–26) | Undercuts on price and is running the same content playbook; likely to rank for "waitlist alternative" queries |
| **QueueForm**                            | $15/mo 1,000 signups; $29 up to 10,000; own domain; form closes at limit                                                               | Cheap "every feature" alternative; hard cap is a weakness to contrast                                          |
| **Waitlistly**                           | MCP-first setup ("your agent sets it up")                                                                                              | Agent-native entrant; signals where the category is heading                                                    |
| **Lighthouse**                           | Validation toolkit (waitlist + surveys + feedback); MCP tutorial content                                                               | Adjacent "validation" positioning; content competitor                                                          |
| **LaunchQueue / Linejump / WaitlistKit** | Indie entrants in Dec roundups                                                                                                         | Bottom-of-market noise; monitor for pricing claims                                                             |

---

## Forms & adjacent competitors

### Typeform — AI pivot upmarket; pricing pressure is the opening

**What changed in the window (engine):**

- **Dec 4** — Typeform Talks Tech published "We went all in on AI—and it's
  made us more human" (YouTube/podcast, 31 min; 189 views, 9 likes).
  Leadership talks about Typeform's future in an AI world and MCP tools around
  Research Flow "about to ship". Two quotable moments:
  - 13:00 — "Typeform has traditionally been a form builder. That's kind of
    our category, data collection, form building."
    https://www.youtube.com/watch?v=03VtZhIcOVQ&t=780s
  - 21:09 — "Why, with all these tools that we have now… Claude. Lovable.
    ChatGPT… why would you pay a Typeform subscription and make a Typeform
    where you can just vibe code one yourself?"
    https://www.youtube.com/watch?v=03VtZhIcOVQ&t=1269s
  - Top comment @Precious_Feeds (2 likes): "Love Typeform! AI and MCP have
    advanced and keeps getting better on the platform 🔥"
- **Dec 12** — AWS Events video "How ISVs ship agent products faster: Twilio and
  Typeform on AgentCore" (188 views). Typeform is courting enterprise agent
  builders.
- **Competitor videos attacking Typeform (all in-window):** Digibase Media
  **Dec 9** "Best Typeform Alternatives in 2027" (975 views);
  Youform **Dec 18** "Typeform alternatives that are actually free";
  Youform **Dec 22** "Best Typeform alternative: Youform vs Tally";
  Toolysto **Dec 20** "Formbricks vs Typeform"; GoHighLevel tutorial **Dec 17**.
- **Nov 30** — Kachori Capitalists podcast "How Youform Hit $18K MRR selling
  SaaS from India": Youform used social listening (F5Bot) to find "whoever is
  complaining about Typeform or other form builder" (12:32,
  https://www.youtube.com/watch?v=QmM0iQn10kA&t=752s), plus a $299 lifetime
  deal that made $30K.
- **Engine totals:** 30 items across 5 sources (YouTube 13, GitHub 12, News
  RSS 2, Podcasts 2, HN 1). News RSS: Demand Gen Report **Dec 22** "Typeform
  Brings Workflows to ChatGPT, Claude".

**Web context:**

- **Oct 6** — Typeform launched **AI Landing Pages** (prompt-to-landing-page
  with native forms, payments, connected workflows; "3.5× more data" claim) —
  https://www.prnewswire.com/news-releases/typeform-launches-ai-landing-pages-to-help-businesses-build-capture-and-convert-in-one-place-302899628.html
- **Nov 2026** — Typeform brings form creation and workflows to ChatGPT and
  Claude — https://www.prnewswire.com/news-releases/typeform-brings-form-creation-customer-insights-and-automated-workflows-to-chatgpt-and-claude-302934615.html
- Free plan is 10 responses/month account-wide and paid Basic is $28/mo annual
  ($39 monthly), Plus $56/$79, Business $91/$129 per third-party 2026 tallies
  (whatayarn, Wodle); confirm against Typeform's live pricing page before
  publishing.

**Waitlyze gap / angle:**

- Typeform's own team asks "why pay when you can vibe-code one?" — and the
  answer for founders is not another Typeform; it is a purpose-built, flat-price
  waitlist + form workspace with verified referrals. Update
  `/alternatives/typeform` with 2026 pricing and AI Landing Pages; publish
  "Typeform alternatives that are actually affordable in 2026" and a
  "Typeform vs Waitlyze" comparison aimed at the exact complaint Youform is
  monetizing. AEO: answer "Why is Typeform so expensive?" and "Does Typeform
  have a free plan in 2026?" directly.

### Tally — MCP + Perplexity + multilingual; owns the AI-form-builder SERP

**What changed in the window (Web + engine):**

- **Dec 15** — Tally connector for Perplexity: create forms from a description,
  edit them, and analyze submissions from chat — https://tally.so/changelog
- **Dec 9** — Multilingual forms (Pro); new MCP tools: delete forms and
  submissions, add/pause/remove webhooks, translate forms — https://tally.so/changelog
- **Nov 27** — "Continue with ChatGPT" SSO; Office Hours sessions.
- **Web** — Tally publishes comparison content that ranks: "The 7 best AI form
  builders in 2027" (calls Tally the best AI form builder; free AI on every
  plan; 4.9/5 G2; "G2 Top Trending Survey Software July 2026" —
  https://tally.so/help/best-ai-form-builders), "Best form builders with MCP
  support", "Tally, a free Jotform alternative" (updated Dec 22), "Typeform
  alternative", "Google Forms alternative".
- Pricing context: free unlimited forms/submissions (fair use; 50k submissions,
  100 GB uploads, 50k emails sustained before custom pricing); Pro $29/mo
  ($24/mo annual); Business $89/mo ($74/mo annual).
- **Engine:** the first run (37 items) was dominated by keyword collisions
  (`TallyPrime` accounting software, the "Tally" song, Tally Room podcast,
  sports); its only relevant hit was a GitHub PR from Waitlyze itself
  (`FALAK097/waitlyze#415`, Dec 27 — "redesign Tally-style drop-offs"). A
  refined second pass anchored to `tally.so` and without YouTube produced one
  important item: **Dec 10** _The Koerner Office Podcast_ — "The Easiest
  $15K+/Month AI Business Nobody Is Talking About" (25 min, 106,795 views,
  2,089 likes). At 4:32 the host uses Tally as the case study for AI
  recommendation engines: "when it names a form builder in its answer, it names
  Tally 340 times and Jot Form 238… And Google Forms 178. So the AI is barely
  reading Tally's own site, but it still recommends it more than anyone else."
  (https://www.youtube.com/watch?v=m2ULmUqOALQ&t=272s). The GitHub hits in the
  second pass were mostly integration noise plus real Tally MCP connector work
  by third parties (e.g. `mexerica-power#2451`, Dec 26).
  Treat the unanchored Tally run as unusable; anchor future runs with `tally.so`.

**Waitlyze gap / angle:**

- Tally is a form builder, not a waitlist: no referral queue, no hosted launch
  page, no broadcast email. That is the wedge for "Tally alternative for
  waitlists" and "Tally vs Waitlyze" — and for "can Tally run a waitlist?"
  (answer honestly: you can collect emails, but no queue/referral/verification
  loop). Also match their MCP/Perplexity content: Waitlyze MCP should be
  documented for Claude/ChatGPT/Perplexity with example prompts.

### Jotform — AI factories, agents, healthcare/EHR, Mailchimp co-marketing

**What changed in the window (engine):**

- **Dec 17** — Podcast interview "Jotform Goes All In on AI Factories"
  (Pascal Levy-Garboua, 62 min). At 10:39: "Inside Jotform's 10 AI factories";
  at **39:04** the CEO says Google traffic is declining while ChatGPT traffic
  compensates ("Google traffic is going down… ChatGPT traffic is compensating
  for that"). URL: https://www.youtube.com/watch?v=77NXUq__hFA&t=2344s
  — a direct, on-record signal that AEO/GEO is now mainstream.
- **Dec 8** — Webinar "From Patient Intake to Your EHR—Automatically | Jotform
  - Keragon" (6,280 views); **Dec 16** "Good Neighbors Episode 3: From First
    Form to Lasting Relationships: Jotform + Mailchimp" (32k views, co-marketing
    with Mailchimp); **Dec 17/23** first-party YouTube tutorials (gift registry,
    donation thermometer); **Nov 30** AI Agents Podcast EP148 "AI Agents That
    Can Use Your Website" (Jotform browser agent, 34.7k views).
- Engine totals: 27 items across 3 sources (YouTube 10, Podcasts 4, GitHub 13;
  GitHub was mostly integration noise).

**Web context:** AI Agents hub (https://www.jotform.com/ai/agents/), Jotform vs
Tally page, programmatic Google Forms AI content, 20k+ templates. Free 5
forms/100 submissions; Bronze $34/mo annual; paid plans single-user below
Enterprise.

**Waitlyze gap / angle:**

- Jotform is winning breadth/compliance/healthcare and co-marketing with
  Mailchimp; it is not competing on pre-launch waitlists or referrals. Keep
  `/alternatives/jotform` aimed at "Jotform is too complex/expensive for a
  launch page", and use the CEO's ChatGPT traffic quote as an internal reason to
  invest in AEO. If Mailchimp customers look for alternatives after the sale,
  Jotform's Mailchimp partnership is a competitor for that attention — our
  Mailchimp page must be clearer about the waitlist use case.

### Fillout — free seats + database workflows; quiet month

**What changed in the window:** Web (pricing verified from fillout.com): Free
1,000 responses/mo, unlimited forms/seats, 20 MB files, logic, payments, PDFs,
workflows, REST API; Starter $15/mo annual ($19 monthly, 2,000 responses); Pro
$40/$49 (5,000 responses, branding removal); Business $75/$89 (unlimited
responses, custom domain, analytics). Fillout's differentiation is two-way
Airtable/Notion/CRM workflows and record pickers (https://www.fillout.com/pricing,
https://fillout.com/help/choose-record-to-update). No public changelog URL
returned 200 during this pass.

**Engine:** 22 items across 3 sources, thin but with two useful in-window
videos: **Dec 23** Kendra's Tool Lab "Tally Forms vs Fillout: Which Free Form
Builder Handles Big Client Files?" (2 views; tests free file-size limits —
Tally 10 MB vs Fillout 20 MB; https://www.youtube.com/watch?v=RcAPbTySl1Q) and
**Nov 27** Youform "Best Fillout alternative for creating forms"
(https://www.youtube.com/watch?v=YrJqUR4dbD0) — Youform is targeting every form
competitor with comparison videos. GitHub (12) and HN (3) hits were unrelated
deployments/automations, not market conversation.

**Waitlyze gap / angle:**

- Fillout is not a waitlist competitor; it wins "forms as a database front end"
  and free seats. Use it in "best free form builder" comparisons only where
  accurate. The opening: Fillout's free plan is capped at 1,000 responses/mo
  while Tally/Youform are unlimited; Waitlyze's free plan shows 500 responses
  but collects unlimited. Don't claim Fillout lacks features it has.

### Youform — the Typeform-alternative playbook in motion

**What changed in the window (Web + engine):**

- **Dec 4** — "Open Claude and ChatGPT right from Youform": Analyze with AI,
  Build in Claude/ChatGPT shortcuts; all plans
  (https://feedback.youform.com/updates/open-claude-and-chatgpt-right-from-youform).
- **Nov 3** — Video questions and video/audio answers, auto-transcribed, free
  plan included. **Nov 24** inline edit on preview + banner layout; **Nov 30**
  cover image options.
- **Nov 30** — Founder podcast (Kachori Capitalists): $18K MRR; social listening
  via F5Bot for Typeform complaints; $299 lifetime deal made $30K.
- **Youform Pages** — AI landing pages live, with 16 designs; free hosting and
  analytics; custom domains/branding removal on Pro
  (https://youform.com/landing-page-builder/,
  https://feedback.youform.com/updates/introducing-youform-pages-ai-landing-pages-for-your-forms).
- **YouTube** — Dec 18 "Typeform alternatives that are actually free"; Dec 22
  "Best Typeform alternative: Youform vs Tally"; 75+ integrations.
- Pricing: free unlimited forms/responses (1 user, branding); Pro $29/mo
  ($20 annual); Business $89 ($60 annual); extra seats $10.
- **Engine:** 12 items across 4 sources (YouTube 9, Podcasts 1, GitHub 1,
  News RSS 1) — no thinness here. Every YouTube hit is Youform's own channel,
  published in-window with comparison/keyword titles and small view counts:
  - **Dec 8** "Stop paying $79/mo for Typeform — Use this free tool instead"
    (12 views; https://www.youtube.com/watch?v=2ldy4ZxZxX0)
  - **Dec 17** "Typeform alternative that gets a lot of good reviews" (12 views)
  - **Dec 18** "Typeform alternatives that are actually free" (18 views, 1
    comment; https://www.youtube.com/watch?v=1-TZwaOcVDM)
  - **Dec 22** "Typeform vs Youform pricing comparison" (7 views),
    "Free Heyflow Alternative: Heyflow vs Youform Pricing" (7 views),
    "Best Typeform alternative: Youform vs Tally" (6 views)
  - **Nov 27** "Best Fillout alternative for creating forms" (14 views)
  - **Nov 30** Kachori Capitalists podcast ($18K MRR; social listening quote)
  - **Dec 10** GitHub PR embeds Youform survey popup (`fnhan/curate-health#325`)
    This is a high-cadence, low-production comparison-video play — worth copying.

**Waitlyze gap / angle:**

- Youform is attacking Typeform from below with free volume and comparison
  content; its weak spots are waitlist mechanics (queue, verified referrals,
  broadcast email) and 1-user free limit. Publish "Youform vs Waitlyze" for
  launch use cases and a "Youform alternative for waitlists" section. Copy the
  short comparison-video format and the Claude/ChatGPT shortcut content.

### Google Forms — AI summaries make the free tier smarter, not wider

**What changed in the window (Web):**

- **Nov 2026** — Gemini "Actionable Insights" roll-out: reads all responses,
  summarizes and recommends next steps (reports say 12+ responses required);
  Gemini question suggestions (PCWorld); response summaries in the Responses tab
  (https://support.google.com/docs/answer/16231981?hl=en,
  https://www.pcworld.com/article/2871298/google-forms-now-uses-ai-to-suggest-questions-and-answers-with-one-click.html,
  https://origami.sa/en/blog/google-forms-ai-survey-analysis/).
- **Engine:** 43 items across 6 sources, mostly "Google" company-news noise
  (Gemini, Antigravity, HN outages, Realm/entertainment). One relevant in-window
  hit: **Nov 28** podcast "Build Your Email List for Free With Google Forms"
  (Carrie J Little, 38 min, 628 views) — confirms ongoing how-to demand for
  using Google Forms as a lightweight list/lead tool
  (https://www.youtube.com/watch?v=NxKheF2O0-c). A refined v2 pass (14 items,
  anchored to `google forms waitlist` and `google forms gemini actionable
  insights`, YouTube omitted) still returned mostly Google-company news (HN
  billing/Antigravity/Play Integrity threads) and only the same podcast; treat
  the engine as low-value for Google Forms and rely on official Google Support
  - press coverage for the Gemini changes.

**Waitlyze gap / angle:**

- Google Forms keeps getting smarter for basic collection, but still has no
  waitlist queue, referral credit, verification loop, broadcast email or landing
  page. The scheduled **Jan 23** article "How to Migrate Google Forms to a
  Waitlist" is well-timed: add an "AI summaries are not a launch system"
  section and the exact import path. Target "Google Forms waitlist" and "can
  Google Forms do referrals?" (no).

### Carrd — integration surface, not a head-on competitor

**What changed in the window:** Web: Pro Lite $9/year, Pro Standard $19/year,
Pro Plus $49/year; free 3 sites; forms require Pro; no native referral queue or
waitlist database. Carrd users are a natural feed for waitlist widgets — both
GetWaitlist and Waitlister publish Carrd guides/templates.
**Engine:** 26 items across 3 sources (YouTube 13, GitHub 12, News RSS 1). Most
is noise/creator content, but three relevant in-window items confirm tutorial
demand: **Dec 14** "Carrd Pro Lite vs Pro Standard vs Pro Plus" (covers pricing,
forms, integrations), **Dec 17** two KnowledgeLoop tutorials (QR code for Carrd,
side-by-side elements), **Dec 19** "Carrd vs Duda", and **Dec 26** Designmodo
"7 Carrd Alternatives for 2027 When One Page Is Not Enough" (News RSS). No
waitlist-specific Carrd conversation in the window.

**Waitlyze gap / angle:** Publish a "Carrd + Waitlyze" embed guide and a
template; it targets "waitlist on Carrd", "Carrd waitlist form" without
fighting Carrd's own brand. Keep Carrd in `/alternatives/carrd` but frame it as
"site builder + waitlist vs all-in-one".

### Mailchimp — ownership change + price pressure = timely opening

**What changed in the window (Web):**

- **Nov 19, 2026** — Intuit agreed to sell Mailchimp to Bending Spoons for
  ~$3.68B ($3.31B cash + $368M stock), expected to close early 2027; Intuit paid
  $12B in 2021. Reuters/CNBC/Intuit IR/SaaStr all covered it. SaaStr notes
  2.9× revenue, 0% growth, and Bending Spoons' history of deep cuts after
  acquisitions.
- **2026 pricing pressure** — Free plan cut to 250 contacts / 500 sends per
  month in January 2026; an October 2026 price increase was reported by
  ActiveCampaign (11% notices). Mailchimp has no native waitlist referrals or
  queue.
- **Mailchimp + Jotform** co-marketing podcast Dec 16 (from Jotform engine run).
- **Engine (32 items, 5 sources — strong in-window signal):**
  - **Dec 4** Notorious B2B Ep. 84 "…Mailchimp's $3.68B Deal":
    https://www.youtube.com/watch?v=AF3RP7PFl6c — at 16:05, commentary on the
    Bending Spoons playbook: "Prices haven't moved yet… The playbook cut costs,
    so R&D, support, services, innovation, and raise costs" (opinion, not fact).
  - **Dec 7** MacVoices #26321 "Bending Spoons Buys Mailchimp…":
    https://www.youtube.com/watch?v=yc58tUab2Tw — panel discusses Mailchimp's
    stagnation and alternatives.
  - **Dec 2** Hacker News "Intuit Enters Agreement to Sell Mailchimp"
    (https://news.ycombinator.com/item?id=50734178). Top comment (guzik):
    "we reduced our MC usage yesterday because of their predatory billing
    practices. Unsubscribed contacts still count towards your billing unless
    you manually archive them. Then there are automatic overage charges…
    https://news.ycombinator.com/item?id=50734793"
  - **Dec 16** Jotform + Mailchimp "Good Neighbors" podcast (32k views) —
    Mailchimp is doing partner content with a form builder.
  - **Dec 4 video, Dec 9 podcast, Nov 30 video**: "Flodesk vs Mailchimp vs
    Kit", "Four Reasons Why I Switched Back to MailChimp" (a counterpoint —
    Mailchimp still has loyal users), and "Constant Contact vs Mailchimp 2026".

**Waitlyze gap / angle:** This is the single best newsjacking window this month.
Refresh `/alternatives/mailchimp` with "What the Bending Spoons deal means for
Mailchimp users" + pricing history (2021 $12B → 2026 $3.68B; free plan cut).
Publish "Mailchimp alternatives for waitlists (2026)" and an FAQ answering "Is
Mailchimp still good for waitlists?" (honest: it is an ESP, not a waitlist). Do
not predict price changes; say terms may change and show what to verify.

---

## Rank-higher playbook

### A. Refresh the comparison cluster (do this week)

Every page below is data-driven from `src/lib/comparison-data.js` and currently
stamped **"Researched on November 9, 2026."** Update the facts and the stamp
only after re-verifying each pricing page; then update `RESEARCHED_ON`.

| Page                                           | What to add / fix (with source)                                                                                                          | Target query                                                                    |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `/alternatives/mailchimp`                      | Bending Spoons sale (Nov 19) + 2026 price increase + Jan free cut; "ESP vs waitlist" decision block                                      | "Mailchimp alternatives", "Mailchimp price increase 2026", "Mailchimp waitlist" |
| `/alternatives/getwaitlist`                    | Free plan closed to new accounts (June 12, 2025); $50 hides queue counts, $250 custom email; Dec 23 migration PR story; migration steps  | "GetWaitlist alternative", "GetWaitlist free plan", "GetWaitlist pricing"       |
| `/alternatives/waitlister`                     | New page builder (Dec 7), MCP (Nov 15), email automations (Nov 1), thank-you layouts (Dec 11); cost ladder $19/$29/$49/$129              | "Waitlister alternative", "Waitlister vs Waitlyze"                              |
| `/alternatives/launchlist`                     | v1 vs v2 explainer; free 100 contacts (not 250); noindex on free pages; $59 for automations/branding at 10k; MCP 40 tools                | "LaunchList alternative", "LaunchList v2", "LaunchList pricing"                 |
| `/alternatives/kickofflabs`                    | Starter $49/mo ($34 annual), Growth $99, Business $179, Enterprise $289; free 50 leads with no campaign email; cost-at-scale vs Waitlyze | "KickoffLabs alternative", "KickoffLabs pricing"                                |
| `/alternatives/typeform`                       | 10 free responses/mo (2026); AI Landing Pages (Oct 6); ChatGPT/Claude workflows (Nov); free plan cap vs Waitlyze                         | "Typeform alternative", "Typeform free plan"                                    |
| `/alternatives/tally`                          | Tally MCP/Perplexity (Dec 9/15); "form builder not a waitlist" wedge                                                                     | "Tally alternative for waitlists"                                               |
| `/alternatives/youform`                        | Youform Pages, Claude/ChatGPT shortcuts (Dec 4), unlimited free responses (1 user) vs waitlist mechanics                                 | "Youform alternative"                                                           |
| `/alternatives/prefinery`                      | $49 Lite → $249 Essentials for API/webhooks; no page builder                                                                             | "Prefinery alternative"                                                         |
| `/alternatives/viral-loops`                    | No free plan; participant caps; Plus $139 for API/domain; review-based billing objection                                                 | "Viral Loops alternative", "Viral Loops pricing"                                |
| `/alternatives/google-forms`                   | Gemini Actionable Insights (Nov 2026); "smart forms are not a launch system"                                                             | "Google Forms waitlist", "Google Forms alternative"                             |
| `/alternatives/jotform`                        | AI Agents/Workflows; free plan 5 forms/100 submissions; single-user paid tiers                                                           | "Jotform alternative"                                                           |
| `/compare` + `/alternatives`                   | Add a "last verified Dec 27, 2026" date and a 2026 free-plan truth table (see below)                                                     | "best waitlist software", "waitlist software comparison"                        |
| `/alternatives/fillout`, `/alternatives/carrd` | Keep accurate; add "when to choose them" and free-limit rows                                                                             | "Fillout alternative", "Carrd waitlist"                                         |

**Spot-check result:** the core numeric fields currently in
`src/lib/comparison-data.js` still match the vendor/December sources seen in
this run (LaunchList $9 entry / 100 free contacts, Waitlister $19 / 100,
GetWaitlist $15 / none for new accounts, KickoffLabs $49 monthly / 50 leads,
Viral Loops $49 / 14-day trial, Prefinery $49, Tally $29 / $290 yr, Jotform
$39, Fillout $19, Typeform $39 monthly / $28 annual / 10 responses, Youform
$29, Carrd $19/yr, Mailchimp $13/mo / 250 contacts). The gap is **currency**:
the page still says "Researched on November 9, 2026" and lacks the December
feature changes, LaunchList tier detail and Mailchimp sale context. Only update
`RESEARCHED_ON` after re-verifying each page you touch.

**Fairness guardrail:** every competitor fact must be linked to its own pricing
or changelog page, with the read date. Where third parties disagree (LaunchList
free 100 vs 250; KickoffLabs $19 vs $49 history), state the date and the source
or leave the disputed number out.

### B. Newsjacking and new content briefs (next 14 days)

| Priority | Draft title / URL                                                                                                                  | Intent + target query                                                                      | Why now (proof)                                                                                                      | Unique asset                                                                                 |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| P0       | **Mailchimp alternatives for waitlists (2026)** — `/blog/mailchimp-alternatives-waitlist` or refresh `/alternatives/mailchimp`     | Commercial: "Mailchimp alternative", "Mailchimp price increase 2026", "Mailchimp waitlist" | Sale to Bending Spoons (Nov 19); free cut (Jan); 2026 price rise                                                     | Dated change log + "is Mailchimp a waitlist?" answer + cost table                            |
| P0       | **GetWaitlist alternative + migration guide** — expand `/alternatives/getwaitlist` and add `/blog/migrate-getwaitlist-to-waitlyze` | Commercial + how-to                                                                        | Free closed; $50/$250 gates; Dec 23 GitHub migration; unverified complaint thread                                    | Export→import steps, API/webhook parity, verified referrals                                  |
| P0       | **What "free waitlist software" actually means in 2026** — `/blog/free-waitlist-software-limits-2026`                              | Informational → commercial: "free waitlist software"                                       | 2026 free-tier changes across Typeform, GetWaitlist, LaunchList, Waitlister, KickoffLabs, Mailchimp, Tally, Youform  | 10-row table with per-vendor source links, verified date; embeddable graphic                 |
| P1       | **Waitlister alternative: page builder, MCP and email in 2026** — refresh `/alternatives/waitlister` + short video                 | Commercial                                                                                 | AI page builder Dec 7; MCP Nov 15; automations Nov 1                                                                 | Feature-by-feature table + flat-pricing comparison                                           |
| P1       | **AI waitlist page builders compared (2026)** — `/blog/ai-waitlist-page-builder`                                                   | Commercial/educational: "AI waitlist page builder", "AI landing page for waitlist"         | Typeform AI Landing Pages (Oct 6); Youform Pages; Waitlister AI builder (Dec 7)                                      | Decision table: what each AI actually edits/publishes; feed into the Jan 21 scheduled post   |
| P1       | **Waitlist MCP servers and form builders with MCP (2026)** — `/blog/waitlist-mcp-server` or `/mcp` landing page                    | Informational → product: "waitlist MCP server", "form builder MCP"                         | Tally MCP (Dec 9/15), Waitlister (Nov 15), LaunchList (40 tools), Typeform (Nov), Youform (Dec 4), Jotform AI Agents | Compare agent capabilities + 5 copy-paste prompts for Claude/ChatGPT/Codex with Waitlyze MCP |
| P1       | **LaunchList v2 pricing and alternatives (plain English)** — refresh `/alternatives/launchlist`                                    | Commercial                                                                                 | v1/v2 confusion across Dec roundups; $59 at 10k for automations                                                      | v1 vs v2 timeline + cost-at-10k calculator                                                   |
| P2       | **KickoffLabs vs waitlist tools: giveaways vs queues** — refresh `/alternatives/kickofflabs` + short                               | Commercial/informational                                                                   | $179 at 10k leads; TL;DR Shorts series; AnyForm                                                                      | Cost-at-10k table + "choose by campaign shape"                                               |
| P2       | **Youform vs Waitlyze for launches** — add section or page                                                                         | Commercial                                                                                 | Youform Pages; $18K MRR story; Claude/ChatGPT shortcuts                                                              | Queue/referral/email feature gap + honest "when Youform wins"                                |
| P2       | **Carrd waitlist form guide** — `/blog/carrd-waitlist-form` or docs integration page                                               | How-to: "Carrd waitlist"                                                                   | Carrd is a common pre-launch page; widgets already publish guides                                                    | Copy-paste embed + referral/queue setup                                                      |

Existing scheduled posts to **augment** (do not change their slugs):

- **Jan 21 — `best-ai-landing-page-builders`**: add Typeform AI Landing Pages,
  Youform Pages, Waitlister's new AI builder and Tally AI/MCP; keep the
  destination-first angle.
- **Jan 23 — `migrate-google-forms-to-waitlist`**: add Gemini Actionable
  Insights (Nov 2026) and the "AI summaries are not a launch system" contrast.
- **Jan 25 — `waitlist-email-deliverability-checklist`**: mention Resend as
  Waitlyze's sender requirement (it is in the Keeps review) and what users must
  set up.
- **Jan 26 — `waitlist-form-vs-survey`**: mention Tally/Youform as free form
  builders vs waitlist software; link the Tally/Youform alternatives pages.

### C. Own the agent era (MCP + AI answers)

Evidence that this is the new battleground: Tally's "best AI form builders in
2027" and "best form builders with MCP support" pages; LaunchList's 40-tool MCP
on every plan; Waitlister's MCP docs and catalog PR; Typeform's "all-in on AI"
podcast and ChatGPT/Claude workflows; Youform's Claude/ChatGPT shortcuts;
Jotform's AI Agents; noca/fomr MCP roundups (Nov 2026).

Do now:

1. **Make `/mcp` a real landing page** (or ensure it is indexable): what it can
   do, which clients (Claude, ChatGPT, Codex, Cursor), OAuth/API-key setup, 5
   example prompts, security/permissions model, link to `/skill.md` and `/docs/api/mcp`.
2. **Publish the comparison** "Waitlist & form builders with MCP support
   (2026)": Tally, Typeform, Jotform, LaunchList, Waitlister, Youform, Waitlyze
   — with what each server can read/write, plan availability and setup friction.
   Cite vendor docs and date the check.
3. **Get listed in MCP directories and roundups**: the hands-on lists (noca,
   fomr, Tally's comparison, getaiform, etc.) are ranking; submit Waitlyze's
   MCP server and a short, accurate description to each that accepts listings.
4. **Update `llms.txt`, `llms-full.txt`, `ai.txt`, `skill.md`/`SKILL.md`** with
   the agent-ready facts and links (these are already routes in the repo).
5. **Add a "Connect Claude/ChatGPT in 2 minutes" doc + GIF** and a 30-second
   vertical video (copy KickoffLabs' TL;DR format).

### D. AEO/GEO distribution: get into the roundups feeding AI answers

Why this matters: a Dec 10 podcast (106k views) uses Tally as the case study
for an "AI recommendation" business — the host reports that AI answers named
Tally 340 times, JotForm 238 and Google Forms 178, even though the AI "barely
read Tally's own site"
(https://www.youtube.com/watch?v=m2ULmUqOALQ&t=272s). Jotform's CEO says the
same thing from the other side: Google traffic is down while ChatGPT traffic
compensates (Dec 17, linked above). In plain terms: **the sources AI reads about
you (roundups, comparison pages, GitHub, docs, community answers) now matter as
much as your own pages.** Waitlyze's own comparison pages are strong; its
weakness is third-party presence and fresh data.

Published in December 2026 (all in `web-supplements.md`):

| Publisher                                                     | Waitlyze mentioned?                          | Action                                                                 |
| ------------------------------------------------------------- | -------------------------------------------- | ---------------------------------------------------------------------- |
| **Keeps** — "Best waitlist tools in 2026" (Dec 23)            | ✅ Yes — "lowest price with your own domain" | Thank/link; confirm pricing ($15 flat) and Resend caveat stay accurate |
| **Swapfire** — "Best Waitlist Tools" (Dec 5)                  | ❌ Not in the 7-tool comparison              | Pitch inclusion with a 5-line sourced fact sheet + comparison table    |
| **QuillForms** — "11 Best Waitlist Software" (Dec 10)         | ❌ Not listed                                | Pitch; they list QueueForm and GetWaitlist but no Waitlyze             |
| **Sortvio** — "6 Best Waitlist Apps" (Dec 25)                 | ❌                                           | Pitch with current pricing and free-plan facts                         |
| **QuartzSpire** — "Waitlist Tools by Free Plan" (Dec 7)       | ❌                                           | Pitch; it is a pure fact table — easiest to update                     |
| **Convika** — "Waitlister alternatives" (Dec 24)              | ❌                                           | Pitch as a listed alternative                                          |
| **LaunchQueue** — "Best Waitlist Tools"                       | ❌                                           | Pitch                                                                  |
| **Mendoop** — "Best Free Waitlist Tools" (Sep, still indexed) | ❌                                           | Pitch                                                                  |
| **WiserReview** — "KickoffLabs alternatives"                  | ❌                                           | Pitch                                                                  |
| **G2 / Capterra / GetApp / Software Advice**                  | GetApp has a Waitlyze listing                | Claim/refresh listings with screenshots and current pricing            |
| **noca / fomr MCP roundups**                                  | ❌                                           | Submit the Waitlyze MCP server                                         |

Also publish a reusable **`/press` or `/compare/facts` page** with verified
pricing, limits, and a one-paragraph description so roundups can copy correct
facts (and link back). Include a "last checked" date.

### E. Social listening and community (copy Youform's playbook)

- Youform's founder (Nov 30 podcast): initial users came from social listening
  (F5Bot) on people complaining about Typeform; $299 lifetime deal made $30K.
- Free signals to monitor this week: "waitlist software", "GetWaitlist",
  "waitlist alternative", "Typeform too expensive", "Tally vs", "Fillout",
  "Jotform alternative", "waitlist referral", "launch waitlist", "Mailchimp
  price increase".
- Reddit threads already surfaced (search snippets, cannot open from this
  network; open manually): the Dec 2026 form-builder thread
  (`r/SaaS 1vymbzz`), r/SaaS "biggest struggle with form SaaS" (`1obgpey`),
  r/nocode "pretty tired of our online form builder" (`1y6xouh`), r/SaaS
  "would you switch for $4" (`1qr79op`), GetWaitlist threads. Reply with
  genuinely useful answers (migration steps, pricing math), never drive-by
  promotion.
- X/Twitter: YC/indie hacker launch threads; tool founders' comparison threads;
  enable X search in last30days later via browser-cookie consent or X API key.

### F. Product & pricing signals to consider (from the research)

- **MCP/AI is table stakes now.** Waitlyze's MCP + open-source + API are
  differentiators only if they are discoverable; package them into a story.
- **Free plan framing matters.** Waitlyze Free shows 500 responses/mo and
  collects unlimited; competitors' free tiers are restrictive. Make the exact
  limits clear in page copy, FAQ schema and comparison tables ("free for the
  first 500 responses recorded each UTC month; signups beyond that are still
  collected").
- **Email is the main friction in third-party reviews** (Keeps: "Waitlyze
  doesn't send email itself. You connect your own Resend account"). Consider a
  first-party Resend setup guide + preflight check (SPF/DKIM/DMARC), or later a
  managed-sender option if support volume justifies it. The Jan 25 deliverability
  post is the right place to address it.

---

## Ready-to-paste jobs for `seo/jobs.md`

```markdown
## Priority 0 — Mailchimp ownership change + 2026 price increase

- Evidence: Intuit agreed to sell Mailchimp to Bending Spoons for ~$3.68B on
  2026-11-19 (Reuters/Intuit IR), after Mailchimp cut its free plan to 250
  contacts in Jan 2026 and raised prices in Oct 2026. `/alternatives/mailchimp`
  is live with Nov 9 data.
- Draft: update `/alternatives/mailchimp` with a dated "What changed for
  Mailchimp users in 2026" block (sale, free-plan cut, price increase) and a
  clear "Mailchimp is an ESP, not a waitlist — when to use each" section; link
  to `/pricing` and the mailchimp-alternative post.
- Success: settled Search Console/Bing impressions and clicks on
  "Mailchimp alternative" and "Mailchimp price increase 2026" 28 days before vs
  after; AI-answer citations for "Mailchimp alternatives for waitlists".

## Priority 0 — GetWaitlist alternative + migration path

- Evidence: GetWaitlist closed its free tier to new accounts (June 12, 2025),
  gates queue hiding at $50 and custom email at $250; on 2026-12-23 GitHub PR
  Xiaopan-AI/harbor#26 migrated a waitlist from GetWaitlist to LaunchList
  citing "getwaitlist.com was unreliable." `/alternatives/getwaitlist` is live.
- Draft: add a "free plan closed / what changed" block, a cost comparison at
  1k and 10k signups, and a step-by-step export→import migration section on
  `/alternatives/getwaitlist` or a dedicated migration post.
- Success: bookings-free signups from organic to the GetWaitlist page; click-through
  from the migration CTA to `/signup`; settled 28-day impressions/clicks on
  "GetWaitlist alternative" and "GetWaitlist free plan".

## Priority 1 — Free waitlist limits index (2026)

- Evidence: Free-tier terms changed across the category in 2026 (Typeform 10
  responses/mo; GetWaitlist closed; KickoffLabs 50 leads/no campaign email;
  LaunchList 100 contacts with noindex on free pages; Waitlister free without
  referrals/email; Tally/Youform unlimited fair use; Mailchimp 250 contacts).
  Waitlyze Free shows 500 responses/mo with unlimited collection.
- Draft: one dated, sourced table page (`/blog/free-waitlist-software-limits-2026`
  or `/compare/free`) with an embeddable table/CSV and an FAQ answering "Is X
  free?". Link from `/compare` and each `/alternatives/*` page.
- Success: links/citations from roundups; settled impressions/clicks on
  "free waitlist software" and long-tail "is <competitor> free"; AI answers cite
  the page.

## Priority 1 — Waitlist MCP + AI page-builder hub

- Evidence: Tally shipped MCP tools Dec 9 and a Perplexity connector Dec 15;
  Waitlister shipped MCP Nov 15 and an AI page builder Dec 7; LaunchList offers
  40 MCP tools on every plan; Typeform (Oct/Nov) and Youform (Dec 4) added AI
  landing pages and Claude/ChatGPT shortcuts; Jotform markets AI Agents and
  Workflows. Tally publishes "best AI form builders in 2027" and "best MCP form
  builders" pages.
- Draft: indexable `/mcp` landing (capabilities, clients, 5 prompts) +
  "Waitlist & form builders with MCP support (2026)" comparison + update Jan 21
  `best-ai-landing-page-builders` with the new launches.
- Success: MCP-related impressions/clicks, connector installs/API key creates,
  inclusion in MCP directories/roundups.

## Priority 1 — Get into December 2026 waitlist roundups

- Evidence: Keeps (Dec 23) lists Waitlyze as "lowest price with your own
  domain"; Swapfire (Dec 5), QuillForms (Dec 10), Sortvio (Dec 25), QuartzSpire
  (Dec 7), Convika (Dec 24), LaunchQueue and Mendoop do not mention Waitlyze,
  and are shaping AI answers for "best waitlist software".
- Draft: publish a `/compare/facts` or `/press` fact sheet (verified pricing,
  free limits, Resend caveat, MCP/API links) and send a short personalized
  pitch to each publisher; claim/refresh G2/Capterra/GetApp/Software Advice.
- Success: ≥3 new listings/mentions linking to waitlyze.com; referral traffic;
  brand/competitor mentions in AI answers.

## Priority 2 — KickoffLabs / LaunchList / Waitlister comparison refreshes

- Evidence: launch motions in the window (KickoffLabs $49/mo Starter, $34
  annual, $179 at 10k leads; LaunchList v1/v2 confusion and $59 Launch tier at
  10k; Waitlister new page builder Dec 7, MCP Nov 15, automations Nov 1).
- Draft: refresh each `/alternatives/*` page with a dated cost-at-10k table,
  the new features, and one fair "when they win" paragraph; add a short video
  or TL;DR block.
- Success: settled 28-day impressions/clicks and assisted signups for each
  alternatives page; measure outbound clicks to competitor pages (should fall).
```

---

## Coverage, limitations, and artifacts

- Engine runs (v5.1.2) saved under `seo/research/last30days-2026-12-27/raw/`:
  one `*-raw.md` per topic plus the `raw/` markdown outputs. Engine writes also
  populated `.last30days-library.db` and `research.db` (ignored by git) in the
  raw directory; remove/ignore them if you do not want the local research store.
- All runs used `--no-browser-cookies`; `~/.config/last30days/.env` keeps
  `BROWSER_CONSENT=false`. No X/Reddit cookies were read.
- Reddit returned HTTP 403 on this network, X was not enabled, keyless web
  search was throttled, and TikTok/Instagram discovery returned errors. So
  "thin" engine results for a brand should **not** be read as "no discussion";
  the web supplements and their dates carry the evidence.
- Third-party Reddit items come from search-result metadata only; they were not
  opened. Treat them as leads to verify manually.
- Pricing and feature claims are as published on the dates linked. Several
  third parties disagree (e.g., LaunchList free contacts; KickoffLabs historic
  price); re-check the vendor's live page before publishing a number.

### Discovery attempt (`--discover "waitlist software"`)

Ran once on 2026-12-27 (saved in `raw/discover/`). It returned only generic HN
tech trends (Claude Duet drops, Intel GPU D270) with single-source evidence and
the "fewer than five topic clusters cleared" note — **no waitlist-software trend
cleared the floor**. Read this as: the category's demand is search/comparison
driven, not driven by a news or community moment this month. Do not wait for a
trending moment; create the moment with newsjacking (Mailchimp) and comparison
content.

### Per-run engine summary

| Topic        |      Engine items | Sources with hits                                                                                                                        | Useful signal for this report                                                                                                                                                           |
| ------------ | ----------------: | ---------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Typeform     |                30 | YouTube 13, GitHub 12, News RSS 2, Podcasts 2, HN 1                                                                                      | Typeform AI podcast (Dec 4), Youform $18K MRR podcast (Nov 30), Typeform alternatives videos, ChatGPT/Claude workflows                                                                  |
| Jotform      |                27 | YouTube 10, Podcasts 4, GitHub 13                                                                                                        | CEO on ChatGPT offsetting Google traffic (Dec 17); AI factories; AI browser agent; healthcare/EHR webinar; Mailchimp co-marketing                                                       |
| Waitlister   |                15 | GitHub 1, HN 5, Techmeme 1, YouTube 8 (mostly noise)                                                                                     | MCP catalog PR (Dec 8); Shruwd cross-promo video; rest noise                                                                                                                            |
| GetWaitlist  |                 5 | GitHub 1, YouTube 4 (noise)                                                                                                              | Migration PR off GetWaitlist (Dec 23)                                                                                                                                                   |
| LaunchList   |                 8 | GitHub 4, YouTube 4                                                                                                                      | Product Hunt alternatives video (Nov 28); migration PR; rest minor                                                                                                                      |
| KickoffLabs  |                 5 | YouTube 4, GitHub 1                                                                                                                      | "TL;DR in 30 seconds" series (Dec 17/18/23); review pricing (Dec 7); site integration PR                                                                                                |
| Prefinery    |                 6 | YouTube 6 (noise)                                                                                                                        | Nothing solid; only web supplement findings apply                                                                                                                                       |
| Viral Loops  |                31 | GitHub 13, HN 7, News 4, Techmeme 4, YouTube 3 (all noise)                                                                               | Nothing solid; only web supplement findings apply                                                                                                                                       |
| Tally        | 37 (v1) / 17 (v2) | v1: GitHub 14, YouTube 9, News RSS 8, Podcasts 5, HN 1 (collision noise). v2: GitHub 14, HN 1, News 1, Podcasts 1                        | v2 Podcast hit (Dec 10, 106k views): Tally is the case study for AI recommendations (Tally named 340× vs JotForm 238, Google Forms 178); v2 GitHub shows third-party MCP connector work |
| Fillout      |                22 | GitHub 12, YouTube 7, HN 3 (noise)                                                                                                       | Two relevant videos: Tally vs Fillout free file limits (Dec 23); Youform "Best Fillout alternative" (Nov 27)                                                                            |
| Google Forms | 43 (v1) / 14 (v2) | v1: YouTube 12, HN 13, GitHub 12, News 4, Podcasts 1, Techmeme 1 (Google-news noise). v2: GitHub 5, HN 5, News 2, Podcasts 1, Techmeme 1 | Both passes mostly Google-company noise; only relevant item is the Nov 28 "Build Your Email List for Free With Google Forms" podcast; web supplements carry Gemini Actionable Insights  |
| Youform      |                12 | YouTube 9 (all first-party), Podcasts 1, GitHub 1, News RSS 1                                                                            | Dense comparison-video cadence vs Typeform/Tally/Heyflow/Fillout (Dec 8–22); $18K MRR + social listening podcast (Nov 30)                                                               |
| Carrd        |                26 | YouTube 13, GitHub 12, News RSS 1                                                                                                        | Thin/noisy; tutorial demand for Pro plan features, QR codes, side-by-side layout; Designmodo "Carrd alternatives" (Dec 26); no waitlist-specific talk                                   |
| Mailchimp    |                32 | YouTube 10, Podcasts 6, News RSS 4, GitHub 10, HN 2                                                                                      | Sale reaction podcasts (Dec 4/7), HN billing complaint (Dec 2), Jotform+Mailchimp podcast (Dec 16), comparison/review videos; Mailchimp loyalist counterpoint                           |

## Quote bank (verbatim, with source)

- Typeform Talks Tech, Dec 4 — "Why, with all these tools that we have now…
  Claude. Lovable. ChatGPT… why would you pay a Typeform subscription and make
  a Typeform where you can just vibe code one yourself?"
  (https://www.youtube.com/watch?v=03VtZhIcOVQ&t=1269s)
- Typeform Talks Tech, Dec 4 — "Typeform has traditionally been a form builder.
  That's kind of our category, data collection, form building."
  (https://www.youtube.com/watch?v=03VtZhIcOVQ&t=780s)
- Jotform AI Factories podcast, Dec 17 — "…Google traffic is going down and the
  reason is… and the ChatGPT traffic is compensating for that."
  (https://www.youtube.com/watch?v=77NXUq__hFA&t=2344s)
- Koerner Office podcast, Dec 10 (Tally case study) — "…when it names a form
  builder in its answer, it names Tally 340 times and Jot Form 238… And Google
  Forms 178. So the AI is barely reading Tally's own site, but it still
  recommends it more than anyone else."
  (https://www.youtube.com/watch?v=m2ULmUqOALQ&t=272s)
- Hacker News comment on "Intuit Enters Agreement to Sell Mailchimp", Dec 2
  (guzik) — "we reduced our MC usage yesterday because of their predatory
  billing practices. Unsubscribed contacts still count towards your billing
  unless you manually archive them… automatic overage charges without any
  warning…" (https://news.ycombinator.com/item?id=50734793)
- Notorious B2B Ep. 84, Dec 4 — "Prices haven't moved yet… The playbook cut
  costs, so R&D, support, services, innovation, and raise costs." (opinion on
  Bending Spoons; https://www.youtube.com/watch?v=AF3RP7PFl6c&t=965s)
- Youform founder, Nov 30 — "We used to see like whoever is complaining about
  Typeform or other form builder and…" (social listening via F5Bot)
  (https://www.youtube.com/watch?v=QmM0iQn10kA&t=752s)
- Xiaopan-AI/harbor#26, Dec 23 — "getwaitlist.com was unreliable. LaunchList's
  REST API covers everything we use from it."
  (https://github.com/Xiaopan-AI/harbor/pull/26)
- KickoffLabs review video, Dec 7 — "The free plan allows for 50 leads per month
  for new users. Paid plans start at $34 per month and reach $202 per month."
  (https://www.youtube.com/watch?v=jCFDpdLuSPg)
- Typeform Talks Tech top comment (@Precious_Feeds, 2 likes) — "Love Typeform!
  AI and MCP have advanced and keeps getting better on the platform 🔥"
  (https://www.youtube.com/watch?v=03VtZhIcOVQ)

- Youform video description, Nov 27 — "Looking for a Fillout alternative with
  unlimited forms and responses on the free plan? Check out Youform — a form
  builder offering unlimited forms, unlimited responses, and most core
  features free forever…" (https://www.youtube.com/watch?v=YrJqUR4dbD0)
