# Weekly SEO/AEO/GEO review — December 21, 2026 IST

## GSC

Used GSC MCP first. Latest settled day: December 19. Final Web data: November 22–December 19 versus October 25–November 21. Daily property totals (not sums of query/page rows):

| Period   | Clicks | Impressions |   CTR | Weighted average position |
| -------- | -----: | ----------: | ----: | ------------------------: |
| current  |      3 |        2554 | 0.12% |                      40.5 |
| previous |      1 |         187 | 0.53% |                      39.9 |

Page and query comparisons were separately retrieved without row caps. Query rows omit anonymized searches. No claim of AI citation gains is inferred from Web performance.

Sitemap valid: 231 URLs, zero errors/warnings. Inspected every live sitemap URL, covering new public pages: {'PASS': 228, 'NEUTRAL': 3}.

- https://waitlyze.com/templates/form-launch-quiz: URL is unknown to Google.
- https://waitlyze.com/docs/security: Discovered - currently not indexed.
- https://waitlyze.com/docs/self-hosting: Discovered - currently not indexed.

### Query evidence

| Query                                 | Impressions |   CTR | Position |
| ------------------------------------- | ----------: | ----: | -------: |
| waitlist software                     |         933 | 0.00% |     41.8 |
| milestone referral program            |          94 | 0.00% |     23.2 |
| waitlist landing page examples        |          54 | 0.00% |     31.9 |
| waitlist email template               |          37 | 0.00% |     24.9 |
| robotstxt seo                         |          34 | 0.00% |       25 |
| gdpr consent                          |          28 | 0.00% |     75.5 |
| how to create robots.txt file for seo |          26 | 0.00% |     13.8 |
| waitlist landing page                 |          23 | 0.00% |     47.9 |
| waitlist landing page optimization    |          20 | 0.00% |     21.7 |
| waiting list landing page             |          19 | 0.00% |     55.8 |

## Bing/IndexNow

Reused the established Bing Webmaster JSON API after reading the prior T3 thread. Retrieved GetFeeds, GetCrawlStats, GetCrawlIssues, GetQueryStats, GetPageStats, GetRankAndTrafficStats and GetUrlInfo for the homepage and priority articles. Credentials excluded from artifacts.

Latest crawl row: 97 pages crawled, 97 indexed, 0 HTTP 4xx, 0 HTTP 5xx, 0 aggregate errors. URL-level crawl issues: 0. Query/page rows: 16 / 14. Bing returned history: 27 impressions, 0 clicks across 29 rows. Bing history is not the fixed GSC comparison window. HttpStatus 0 in URL records does not establish a live HTTP failure.
Bing feed Success but 226 URLs versus 231 live. SubmitFeed attempt returned no acknowledgement; readback remained 226. Refresh remains unconfirmed; do not claim success. Existing IndexNow script submitted only the three confirmed-live neutral URLs, HTTP 200. No local unpublished content submitted.

## Mojeek

All 231 sitemap URLs plus `/site-map` returned HTTP 200 using MojeekBot, with canonical tags, server-rendered H1s, and no page robots noindex/nofollow. Public paths are allowed by robots.txt. Both sites already provide crawlable HTML site maps; no duplicate index added. User-agent simulation verifies delivery, not authentic crawler activity.

Tested exact domain/brand and site-scoped queries with an additional term. Personal queries and Waitlyze brand query returned CAPTCHA; `site:waitlyze.com waitlist` returned 403. PageQuery presence and index coverage are therefore unknown, not zero. No bypass attempted.

Mojeek has no public manual add-URL service. Prioritize genuine incoming links and HTML navigation rather than repeated XML submissions. If absence is independently confirmed, use [official contact](https://www.mojeek.com/about/contact) or [webmaster community](https://community.mojeek.com/t/crawling-and-webmaster/215), supplying crawlability evidence. No escalation sent.

## Firecrawl research

Applied firecrawl-seo-audit, firecrawl-market-research and better-writing. Mapped both live sites, scraped the main opportunity article, and searched three opportunities per site. Research artifacts are in `/tmp/seo-weekly-20261221/`; do not treat temporary evidence as permanent storage.

| Page                                                                  | Impressions |   CTR | Position |
| --------------------------------------------------------------------- | ----------: | ----: | -------: |
| https://waitlyze.com/blog/best-waitlist-software-for-startup-founders |        1015 | 0.00% |     40.3 |
| https://waitlyze.com/blog/waitlist-landing-page-examples              |         258 | 0.00% |     34.4 |
| https://waitlyze.com/blog/milestone-referral-program-guide            |         146 | 0.00% |     26.3 |

Software comparison intent: choose pre-launch signup/referral tools, not restaurant queues. [Science of Apps](https://scienceofapps.com/blog/waitlist-tools/) compares alternatives and pricing. Existing Waitlyze title, snippet, selection criteria, disclosures, FAQ and internal comparison/pricing links already address this. Avoid unsupported “best” or conversion claims.

Landing-page intent: visual examples. [Built for Mars](https://builtformars.com/design-examples/waitlist-pages) and [One Page Love](https://onepagelove.com/section/waitlist) provide screenshots. Existing article accurately presents design patterns, with practical headings and template links; a stronger future addition needs original screenshots, not copied competitor examples.

Referral intent: thresholds, reward eligibility and fulfillment cost. [Viral Loops](https://viral-loops.com/templates/milestone-referral) covers milestone mechanics. Existing article now has a fictional tier table and cumulative versus highest-only budget arithmetic. Updated December 16; prior weekly changes are already incorporated. Do not rewrite before a meaningful post-edit observation window.

## Waitlyze Reddit research

Reviewed December 15–21 notes: only December 19 exists. Outstanding marketplace discussion was recorded there; no new reply or current buyer status verified. Fresh public search supplemented missing days. No Monid helper, paid endpoints, wallet credit, scraping restricted content or outreach used. Reviewed [Spam](https://support.reddithelp.com/hc/en-us/articles/360043504051-Spam) and [Responsible Builder](https://support.reddithelp.com/hc/en-us/articles/42728983564564-Responsible-Builder-Policy). Live SaaS/no-code rule pages exposed only a shell; current rules remain unverified, so no posting clearance.

- Demand validation: [December 17 discussion](https://www.reddit.com/r/SaaS/comments/1yn03v9/) is a general need signal, not a verified software buyer. Match landing-page article and templates to this need; measure article-to-template clicks over the next 28 days.
- Signup expectations and marketplace qualification: [December 10 discussion](https://www.reddit.com/r/SaaS/comments/1yh8l69/) is a vendor showcase, excluded as a buyer lead. Historical notes suggest cohort segmentation; match existing pre-launch survey guide, measure guide-to-template clicks. No new duplicate guide.
- Form migration/cost constraints: December 19 notes link a [November 27 Jotform request](https://www.reddit.com/r/nocode/comments/1y6xouh/). Historical signal, current need unverified; payments/offline requirements prevent claiming full fit. Match comparison pages; measure comparison-to-pricing clicks. GSC evidence is weak for this need, so defer content investment.

Reviewed latest 35 PR titles: #363 already adds launch quiz/pre-launch survey guidance; weekly #352 work is incorporated. No duplicate feature/content work. Up to three needs are recorded with evidence limits; no personal details retained. No promotion, votes, DMs or replies published.

## Files changed

This dated report and the credential-free evidence JSON only. Source review found recent relevant improvements already present; no evidence justified another rewrite. Better-writing: no actionable findings in inspected copy; retain explicit fictional-example framing and descriptive destination links.

## Validation

Read AGENTS.md and the installed Next.js metadata guide before changes. Original dirty/behind checkouts and their dependency installations were preserved. The initial audit reused a symlink to the original checkout's dependencies, which caused dependency-purge protection, Turbopack root restrictions and unresolved @shikijs imports. A webpack fallback also failed on Prisma WASM parsing. For final validation, replaced only the isolated checkout's dependency symlink with a frozen-lockfile install under Node 24.11.0, then moved stale generated build caches to `/tmp/waitlyze-dec21-build-cache.b3J1fG`. No source, lockfile or Next.js configuration change was required.

Evidence archive: `docs/seo-evidence-2026-12-21.json` contains the exact page/query comparison and URL inspection results, plus credential-free Bing readback.

Final validation: `pnpm install --frozen-lockfile` passed with supply-chain checks under Node 24.11.0. `pnpm check` passed after formatting the report evidence archive: Oxlint and Oxfmt found no remaining issues. Normal `pnpm build` passed with exit code 0, compiling in 103 seconds and generating **519/519 static pages**. Two existing CSS `::highlight` optimization warnings remain; the missing @shikijs imports and Turbopack root errors were resolved by the isolated dependency installation and cache recovery. Both installed SQLite addon versions passed an in-memory `select 1` probe. Build-only auth/storage placeholders were used, not production credentials. Local production-server checks returned 200 for `/`, `/site-map`, `/sitemap.xml`, `/docs/security`, `/docs/self-hosting` and `/templates/form-launch-quiz`. No production-integration readiness claim is implied.

The scheduled audit initially left its report and evidence local. The user subsequently authorized PR publication for this week's work and future weekly passes, and authorized merging this week's PRs after validation and successful checks. No manual deployment is included.

- Evidence file: `docs/seo-evidence-2026-12-21.json`.
- Dated Reddit notes: `~/Downloads/Waitlyze-Reddit/2026-12-21.md` (Waitlyze only).
