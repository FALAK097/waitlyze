# Weekly SEO/AEO/GEO review — December 14, 2026

## GSC

Property: `sc-domain:waitlyze.com`. Final Web data through December 12. Compare **November 15–December 12** against **October 18–November 14**.

| Period           | Clicks | Impressions |   CTR | Average position |
| ---------------- | -----: | ----------: | ----: | ---------------: |
| Current 28 days  |      4 |       2,280 | 0.18% |             38.1 |
| Previous 28 days |      0 |           0 |     — |                — |

The zero baseline reflects early-site reporting, not a measured decline. Query rows omit anonymized searches; page impressions can exceed property impressions. The current query `waitlist software` has 913 impressions, zero clicks, position 41.2; `milestone referral program` has 89, zero clicks, position 21.9; `waitlist landing page examples` has 63, zero clicks, position 31.2.

| Opportunity                    | Page impressions | Clicks | CTR | Position |
| ------------------------------ | ---------------: | -----: | --: | -------: |
| Best waitlist software         |              976 |      0 |  0% |     39.2 |
| Waitlist landing-page patterns |              248 |      0 |  0% |     33.8 |
| Milestone referral program     |              130 |      0 |  0% |     21.4 |

The robots article has 131 impressions at 38.0 and email templates has 130 at 34.2. They remain watch items. Articles revised December 9 do not yet have a meaningful post-edit evaluation window, so this pass avoids repeatedly rewriting their titles and positioning.

GSC sitemap: **valid, 215 submitted URLs, zero errors/warnings**, downloaded December 13 at 15:14. URL Inspection covered the complete live sitemap: **209 PASS / submitted and indexed; 6 neutral**. This includes every newly published/changed public URL.

| Neutral URL                    | GSC state                       |
| ------------------------------ | ------------------------------- |
| `/site-map`                    | Discovered, not indexed         |
| `/docs/integrations/cal`       | Unknown to Google               |
| `/docs/integrations/coda`      | Crawled December 4, not indexed |
| `/docs/integrations/jotform`   | Unknown to Google               |
| `/docs/integrations/wordpress` | Discovered, not indexed         |
| `/refund-policy`               | Discovered, not indexed         |

All six return crawlable 200 HTML with canonicals and are in the live sitemap. These are indexing/discovery states, not observed HTTP or noindex defects; review their trend on the next pass instead of adding duplicate submissions or unsupported content.

## Bing and IndexNow

Used the established Bing Webmaster JSON API after discovering that the exposed Composio Bing tools have no active connection. No credentials were printed or saved in repository files.

| API                          | Result                                                                                                                                                |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| GetFeeds                     | Initially successful with 147 URLs; live sitemap has 215. A justified SubmitFeed refreshed it. Follow-up confirms Success and **215 URLs**.           |
| GetCrawlStats                | Latest row: 79 crawled pages, 59 in index, 78 HTTP 2xx, 4 HTTP 4xx, 0 HTTP 5xx, 6 robots-blocked records, 4 aggregate crawl errors.                   |
| GetCrawlIssues               | Empty. No URL-specific code fix can be inferred from the aggregate errors.                                                                            |
| GetQueryStats / GetPageStats | 12 query rows / 11 page rows, sparse visibility.                                                                                                      |
| GetRankAndTrafficStats       | 22 impressions / 0 clicks across returned daily rows; this API's returned history is not a fixed 28-day GSC comparison.                               |
| GetUrlInfo                   | Crawl records exist for software comparison, landing-page patterns and milestone guide. API HttpStatus 0 is not a live failure; live URLs return 200. |

[Existing IndexNow workflow](https://github.com/FALAK097/waitlyze/actions/runs/49120762968) succeeded December 13 for main `795312d1`. A duplicate manual submission was unnecessary. The milestone-guide edit remains local and was not submitted as if deployed.

## Mojeek

Tested `Waitlyze` and `site:waitlyze.com waitlist`. Both returned HTTP 403 with a network/automated-query restriction. This prevents a PageQuery/index-coverage conclusion. No bare site-operator result was treated as proof of absence.

All **215 live sitemap URLs** returned HTTP 200 with the MojeekBot user-agent, a canonical URL, server-rendered H1 content and no page-level noindex directive. Robots.txt permits public paths and excludes private app routes. The existing HTML site map already covers features, use cases, glossary, tools, templates, comparisons, articles and docs, so no additional site map is needed. User-agent checks do not verify genuine crawler source IPs.

[Mojeek bot guidance](https://www.mojeek.com/bot.html) documents robots/noindex behavior. The [official webmaster discussion](https://community.mojeek.com/t/crawling-and-webmaster/215) describes link discovery and the absence of a public manual add-URL service. Preserve crawlable HTML and genuine incoming links; if accessible domain searches later show no result, send technical evidence through [Mojeek contact](https://www.mojeek.com/about/contact) or its community. XML sitemap submission does not guarantee Mojeek discovery.

## Firecrawl research and writing

Firecrawl mapped **147 URLs** on this run, while the live XML sitemap and GSC list **215**. This is a discovery/cache coverage difference, not evidence that 68 URLs are broken. Direct live checks covered all 215. Six owned pages across both projects were scraped successfully; current results were searched for the three Waitlyze opportunities below.

| Opportunity           | Current result intent and sources                                                                                                                                                                                                                                                              | On-page decision                                                                                                                                                                                                                                                                                                                                                                                     |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Waitlist software     | [LaunchList](https://getlaunchlist.com/) and [Waitlister](https://waitlister.me/) target pre-launch signups; other results target restaurant queues.                                                                                                                                           | Existing title and snippet specify startup/pre-launch scope. It has a short answer, comparison criteria, seven tools, FAQs, pricing sources and internal links to plans, docs and alternatives. Revised Dec 9; allow time for recrawl rather than another broad rewrite. Published by Waitlyze, with that perspective disclosed.                                                                     |
| Landing-page examples | [ConvertFlow](https://www.convertflow.com/campaigns/coming-soon-landing-pages) and visual galleries offer concrete examples.                                                                                                                                                                   | Existing article accurately calls itself ten design patterns, not measured case studies. Headings, FAQs, template/checklist links and original explanatory copy are useful. A future illustrated examples section needs original screenshots and source verification; no copied examples or conversion claims added. Revised Dec 9.                                                                  |
| Milestone referrals   | [Viral Loops](https://viral-loops.com/templates/milestone-referral), [SparkLoop](https://help.sparkloop.app/en/articles/5865026-milestone-referral-rewards) and [Yotpo](https://www.yotpo.com/glossary/what-is-a-referral-milestone-bonus/) cover thresholds, reward types and implementation. | Existing guide defines the term, eligibility, fraud checks and measurement but lacks a concrete tier/cost example. Added an original fictional SaaS plan with a 3/5/10 table, explicit cumulative-cost arithmetic, fulfillment limits and a link to the existing reward calculator. Clearly labeled illustrative, not customer evidence or a performance benchmark. Modified date reflects the edit. |

The worked example budgets $2 + $8 + $30 = $40 for a participant who earns all rewards; 25 such participants cost $1,000, plus rewards earned by lower-tier participants. These are hypothetical fulfillment costs, not product fees. The guide continues to state that the team fulfills rewards; a ledger entry does not fulfill them automatically.

Better-writing review: destination-specific link labels, consistent terminology and explicit example framing. Approve for the inspected addition only. No keyword stuffing, copied competitor prose, meta-keyword changes or unsupported uplift claims.

## Files and validation

- `content/blog/milestone-referral-program-guide.mdx`: worked example and editorial modified date.
- `docs/seo-search-performance-2026-12-14.md`: this report.
- Read AGENTS.md and installed Next.js 16.4.5 metadata guide before editing.
- `pnpm check`: passed (Oxlint and Oxfmt).
- Targeted Vale: passed, zero findings after syncing the configured style packages.
- `pnpm build`: completed successfully, **494/494 static pages**. It reported a local SQLite native-addon ABI mismatch because dependencies were installed under Node 26 and the build uses Node 24. Rebuilt the local addon under Node 24 and verified both installed versions (12.11.1 and 13.2.0) can open an in-memory database and execute `select 1`. Existing Cloudflare Durable Object, CSS highlight and Turbopack broad-pattern warnings remain; no production auth/database readiness is implied by this public-content build.
- Build uses Node 24 and non-production placeholders for required auth/storage environment fields; it does not verify production integrations.
- Production-server smoke checks: edited article, reward calculator, `/site-map` and `/sitemap.xml` returned 200. The article contains the new worked example and the original canonical URL.
- `git diff --check`: passed.
- Worktree: `/Users/falakgala/projects/.worktrees/waitlyze-seo-weekly-2026-12-14`; branch `codex/weekly-seo-2026-12-14`, based on `795312d1`.
- Original dirty checkout preserved. The scheduled audit was initially local; the user subsequently authorized committing, pushing and raising a PR. No merge or deployment is included.
- Independent review approved the content change, example arithmetic, calculator link and rendered output.
