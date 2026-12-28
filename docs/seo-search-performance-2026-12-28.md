# Weekly SEO/AEO/GEO audit — December 28, 2026 IST

Status: draft audit; access and inspection gaps below remain open. No production changes and no confirmed submissions; no submission was repeated after interruption.

## GSC

GSC MCP used first. Final Web comparison: November 29–December 26 versus November 1–28. Settled through December 26. Property totals include subdomains; page/query rows are separate and anonymized queries are omitted.

| Period   | Clicks | Impressions |   CTR | Weighted position |
| -------- | -----: | ----------: | ----: | ----------------: |
| current  |      3 |        2415 | 0.12% |              43.4 |
| previous |      3 |         670 | 0.45% |              35.6 |

Sitemap MCP status: valid, zero errors/warnings; 235 submitted URLs. Full query, page, query/page and daily exports are in the evidence JSON.

Priority pages (at least 25 impressions and CTR below 2%, or position 4–15):

| URL                                                                   | Impressions |   CTR | Position |
| --------------------------------------------------------------------- | ----------: | ----: | -------: |
| https://waitlyze.com/blog/best-waitlist-software-for-startup-founders |         822 | 0.00% |     41.9 |
| https://waitlyze.com/blog/waitlist-landing-page-examples              |         229 | 0.00% |     37.6 |
| https://waitlyze.com/blog/milestone-referral-program-guide            |         144 | 0.00% |     30.3 |

URL inspection was interrupted and some requests returned DNS errors for searchconsole.googleapis.com. Complete coverage of every changed public URL is not established. A resumed MCP inspection confirmed /mcp-server, /compare/facts and /blog/mailchimp-alternatives-waitlist PASS (submitted and indexed), crawled December 27–28.

## Bing/IndexNow

Read the established prior T3 thread and reused its JSON API route. Resumed collection could not recover an available credential from the local credential source. Complete fresh GetFeeds/GetCrawlStats/GetCrawlIssues/GetQueryStats/GetPageStats/GetRankAndTrafficStats/GetUrlInfo coverage remains outstanding; no historical figures substituted. No SubmitFeed or IndexNow action repeated after interruption because prior request completion could not be established. No unpublished URL submitted.

## Mojeek

Exact domain, brand and site-scoped queries with a term were attempted; see credential-free evidence for status/CAPTCHA observations. Missing or blocked results leave PageQuery/indexing unknown. Simulated MojeekBot HTTP requests establish response delivery only, not authentic crawler activity. Live sitemap URLs, robots and rendered-page checks are retained when collection succeeded. Both sites already have /site-map; no duplicate HTML index is warranted.

Mojeek discovery depends on crawlable HTML navigation and genuine incoming links. No manual add-URL submission made. Official escalation: https://www.mojeek.com/about/contact and https://community.mojeek.com/t/crawling-and-webmaster/215. No contact sent.

## Firecrawl research

Applied firecrawl-seo-audit, firecrawl-market-research and better-writing. Fresh Firecrawl maps retained in ~/Downloads/seo-weekly-2026-12-28/. Earlier temporary SERP artifacts were lost; resumed public search is a fallback, not a claim of completed Firecrawl competitor scraping.

Top opportunities: software comparison, landing-page examples and milestone referrals. The software guide already has decision criteria, disclosures and comparison/template/docs links; however, its December 7 price verification predates PR #429 (December 27). Next action: reconcile guide facts against that refreshed source before proposing an edit. Landing-page result intent favors original visual examples: https://kickofflabs.com/blog/waitlist-landing-page-examples/. Referral intent favors concrete thresholds and fulfillment mechanics: https://www.prefinery.com/referral-programs-platform/demo. Original screenshot/example work requires further verification; no copied text or unsupported conversion claims added. PR #429 already adds MCP hub, fact sheet, comparison updates and scheduled content; do not duplicate it.

## Waitlyze Reddit research

Reviewed December 21–27 note availability: only December 21 exists. Outstanding reply status remains unverified. Fresh public web search supplemented missing daily notes; no Monid helper, wallet credit, restricted-page scraping or outreach used. Current community rules and authorized Reddit Pro access were not verified; no posting clearance or publication. Policies: https://support.reddithelp.com/hc/en-us/articles/360043504051-Spam and https://support.reddithelp.com/hc/en-us/articles/42728983564564-Responsible-Builder-Policy.

- Hosted signup capture: historical request https://www.reddit.com/r/SaaS/comments/1k7eacv/best_site_to_host_your_waitlist/ (2025; current buyer status unknown). Match software guide (822 impressions); measure guide-to-template clicks over 28 days.
- Visual launch/referral workflow: historical discussion https://www.reddit.com/r/SaaS/comments/1d5l6ov/whats_the_best_saas_waitlist_solution/ (2024; vendor replies excluded). Match examples/referral guides (229/144 impressions); measure guide-to-template clicks.
- Complex form migration: historical request https://www.reddit.com/r/nocode/comments/18oimyw/actual_jotform_alternative/ (2023). Two-way database requirements are not established product fit. Weak GSC evidence for this need; defer new content and verify demand first.

Results are distinct discussions, not verified current prospects. Vendor showcases and a resolved Fillout/Airtable request were excluded. No personal data retained; no promotion, votes, DMs or replies.

## Files changed

Only this dated report and docs/seo-evidence-2026-12-28.json. No source/content change justified by the completed evidence. Better-writing review of inspected copy: no actionable writing findings; approval does not extend to uninspected pages.

## Validation

Read each AGENTS.md and installed Next.js generate-metadata.md before source changes (none made). Fresh origin/main worktrees preserve original dirty checkouts. Frozen dependency installs completed under Node 24.11.0 inside both isolated worktrees; no dependency symlinks or wider-root cache reuse. Personal Site declares no Node pin; Node 24 was used. Waitlyze declares Node 24. The explicit scheduled request authorizes local builds despite Waitlyze AGENTS.md reserving them for CI.

Fresh pnpm build passed with exit code 0. All 235 live sitemap URLs returned HTTP 200 under the simulated MojeekBot user agent; Mojeek search access remained blocked, so indexing is unknown. Build-only auth/storage placeholders were used; this does not validate production integrations. Existing CSS highlight warnings remain. Independent review checked metric accuracy, privacy and scope; findings addressed. CI remains pending. Draft status is required until inspection, research and provider-access gaps are resolved.
