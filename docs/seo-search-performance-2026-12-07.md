# Weekly SEO/AEO/GEO performance pass — 2026-12-07

## Executive summary

- Google Search Console's latest finalized 28-day window is **November 8–December 5**. Waitlyze recorded **4 clicks / 1,567 impressions** (0.26% CTR, average position 36.6). The preceding 28 days had no impressions; this is an early-site baseline, not a decline.
- The largest search opportunity is `/blog/best-waitlist-software-for-startup-founders` (708 page impressions, position 38.0), driven mostly by the broad `waitlist software` query. The current result set mixes launch-signup tools with in-person queue products. The article now states its scope, adds comparison criteria and official pricing links, and corrects outdated KickoffLabs and GetWaitlist plan details.
- A second content issue was found in the AI robots article: it contained unsupported traffic/crawl statistics and overstated the effect of blocking bots on citations. It now distinguishes search crawlers, training controls, user-triggered fetches, and link previews using primary-source documentation.
- Google's sitemap is processed with **147 URLs** and no errors or warnings. Bing had only 132 URLs in its stored feed; after confirming the live sitemap contains 147, `SubmitFeed` was accepted on Dec 7 and Bing now reports the feed as pending.
- Mojeek search checks were blocked by Altcha. This prevents a PageQuery/indexing conclusion; no claim of zero indexing is made. MojeekBot can fetch the public pages, and the site already has a human-readable HTML map.

## Google Search Console

Property: `sc-domain:waitlyze.com`\
Search type: Web; finalized data through December 5.

| Period       | Clicks | Impressions |   CTR | Impression-weighted position |
| ------------ | -----: | ----------: | ----: | ---------------------------: |
| Nov 8–Dec 5  |      4 |       1,567 | 0.26% |                         36.6 |
| Oct 11–Nov 7 |      0 |           0 |     — |                            — |

There were impressions on 19 days in the current window. The previous period has no Search Console impressions, so there is no meaningful pre/post performance baseline.

### Priority pages and query evidence

| Page                                                | Clicks | Impressions | CTR | Avg. position | Matching query evidence                                                                           |
| --------------------------------------------------- | -----: | ----------: | --: | ------------: | ------------------------------------------------------------------------------------------------- |
| `/blog/best-waitlist-software-for-startup-founders` |      0 |         708 |  0% |          38.0 | `waitlist software`: 651 query impressions, position 39.4                                         |
| `/blog/waitlist-landing-page-examples`              |      0 |         163 |  0% |          32.0 | `waitlist landing page examples`: 43 query impressions overall; 30 for this page at position 19.9 |
| `/blog/how-to-set-up-robots-txt-for-ai-seo`         |      0 |         106 |  0% |          41.5 | `robotstxt seo`: 29 query impressions, position 28.0; `robots.txt for ai`: 14, position 46.6      |
| `/blog/waitlist-email-templates`                    |      0 |         101 |  0% |          30.9 | `waitlist email template`: 42 query impressions overall; 27 for this page at position 20.6        |

### Changed URL inspection and sitemap

GSC batch inspection covered **77 changed or newly published public URLs** since the previous Nov 30 review:

- **71** returned `PASS` / submitted and indexed.
- **6** returned neutral states: `/docs/integrations/cal` and `/docs/integrations/jotform` are discovered but not indexed; `/docs/integrations/wordpress` is not yet known to Google; `/docs/integrations` canonicalizes to `/docs/integrations/overview`; `/site-map` is discovered but not indexed; `/agent-instructions.md` is crawled but not indexed as intended.
- Recent integration guides are only a few days old. They are crawlable, appear in the sitemap, and were not manually resubmitted to Google.
- GSC shows `llms.txt` and `llms-full.txt` with Nov 13 inspection dates. Current production responses already send `X-Robots-Tag: noindex`; the inspection snapshots are stale.

Sitemap: `https://waitlyze.com/sitemap.xml` — processed, **147 URLs**, **0 errors / 0 warnings**, downloaded Dec 6. The sitemap-details response returned `indexed: 0`, which conflicts with individual inspections showing many indexed pages; it was not treated as a sitewide index-coverage total.

## Bing Webmaster and IndexNow

The Bing Webmaster JSON API was called through the established API path. Credentials are not included in this report.

| Check                            | Result                                                                                                                                       |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `GetFeeds` before resubmission   | `https://waitlyze.com/sitemap.xml` was `Success`, 132 URLs; last submitted Nov 30 and crawled Dec 3                                          |
| Live sitemap comparison          | GSC and the live XML sitemap contain 147 URLs, 15 more than Bing's stored snapshot                                                           |
| `SubmitFeed`                     | POST accepted with **HTTP 200** on Dec 7; feed now reports `Pending` while Bing refreshes, with the old 132-URL snapshot still displayed     |
| Latest `GetCrawlStats`           | Dec 6: 102 pages crawled, 32 in index, 38 HTTP 2xx, 2 HTTP 4xx, 0 HTTP 5xx, 1 robots-blocked URL, 2 aggregate crawl errors                   |
| `GetCrawlIssues`                 | Empty; no URL-level detail returned for the aggregate counts                                                                                 |
| `GetQueryStats` / `GetPageStats` | Sparse rows on a few dates; no clicks                                                                                                        |
| `GetRankAndTrafficStats`         | 19 impressions / 0 clicks across returned daily rows                                                                                         |
| `GetUrlInfo`                     | The best-software article has a Nov 30 crawl record; landing-page examples has a Dec 6 record; no record was returned for the robots article |

The existing IndexNow workflow completed successfully on **December 6** for the latest `main` head, after the public content changes were deployed. No duplicate manual IndexNow submission was made; this pass's edits were not part of that submission and have not been deployed.

## Mojeek discovery

Queries included terms in every case:

- `"Waitlyze" waitlist software`
- `site:waitlyze.com waitlist software`

Both Mojeek result pages presented an **Altcha verification challenge**. PageQuery/domain results were not accessible, so this report does not claim that Waitlyze is absent from Mojeek.

Requests using the MojeekBot user-agent returned HTTP 200 for the 78 changed/current public URLs checked; public HTML was server-rendered with H1 content, self-canonical URLs, and `index, follow` directives. `/robots.txt` allows the homepage and sitemap while disallowing private app paths. `/sitemap.xml` returns 147 URLs. `/site-map` is a crawlable, human-readable directory with internal links to public pages. This checks the response to that user-agent string; the crawler's source IP was not verified from server logs.

Mojeek's [crawler guidance](https://www.mojeek.com/bot.html) says it follows robots.txt and `noindex`/`nofollow` meta tags. Its [crawling and webmaster discussion](https://community.mojeek.com/t/crawling-and-webmaster/215) and [indexing guidance](https://community.mojeek.com/t/indexing-my-site-on-mojeek/2170) say there is no manual add-URL service and XML sitemaps are not used for URL discovery in the same way as Google/Bing. If PageQuery remains absent after crawlable internal links and genuine external links are established, use [Mojeek contact](https://www.mojeek.com/about/contact) or the official community forum.

## Firecrawl research and copy review

Firecrawl mapped **147 live URLs**, scraped the four highest-signal articles, and searched current result pages for the top three opportunities.

### On-page comparison

| Opportunity                    | Titles and snippets                                                                                                                                                                                                                                                                                                  | Headings and question coverage                                                                                                                                                                                      | Internal links, originality, and freshness                                                                                                                                                                                                                                                                          |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Best waitlist software         | The title targets “Best Waitlist Software for Startup Founders”; the snippet promises free tiers, referral mechanics, and APIs. Result pages split between venue queues and pre-launch SaaS tools, so the opening now states which category this guide covers.                                                       | The page has a short answer, seven-tool comparison, tool-specific sections, an under-$20 section, and FAQs. New criteria clarify price, signup limits, hosted pages versus embeds, referrals, and developer access. | Internal links point to `/compare`, `/alternatives`, `/pricing`, and related guides/tools; new official pricing links support competitor facts. The comparison remains the team's own product perspective, stated transparently. Pricing checked Dec 7; modified date updated.                                      |
| Waitlist landing page examples | Current result titles promise named examples (Flowjam's “7 examples,” Taqwah's “11 examples,” and Ploy's live-page roundup). Their snippets include conversion claims that are not always tied to visible evidence. Waitlyze's title and description say “examples & patterns” and explicitly describe ten patterns. | The article has ten use-case headings, a “How to choose” section, and FAQs. It answers what makes a page effective and how to select a pattern.                                                                     | Links connect to templates, a checklist, metrics, and the referral guide. The patterns are original and intentionally not presented as named-brand case studies; no unsupported conversion figures were added. Updated Nov 30; GSC last crawled Nov 28. No rewrite.                                                 |
| Robots.txt for AI SEO          | The title targets “robots.txt for AI SEO”; the old description claimed blocking bots destroys citations. It now states the actual scope: crawler roles, user-requested fetches, training controls, and Next.js rules.                                                                                                | New sections separate search, training/model use, user-initiated fetches, link previews, and security; FAQs answer crawler selection and robots.txt limits.                                                         | Internal links point to the site map, LLM index, and API docs; official Google, OpenAI, Anthropic, and Perplexity sources support the distinctions. Unsupported request, crawl-volume, CTR, and guaranteed-citation claims were removed. Updated Dec 7; production GSC inspection was indexed, last crawled Nov 27. |

The email-template page is a fourth watch item (101 page impressions, position 30.9; the exact `waitlist email template` query has 27 page-specific impressions at position 20.6). It already offers seven copy-ready messages and a matching snippet, so it was not rewritten this week.

## Files changed

- `content/blog/best-waitlist-software-for-startup-founders.mdx` — clarify pre-launch category, document comparison criteria and pricing check date, link vendor pricing sources, and correct current plan terms.
- `content/blog/how-to-set-up-robots-txt-for-ai-seo.mdx` — remove unsupported statistics and claims; explain crawler roles using primary documentation; refresh the modified date.
- `docs/seo-search-performance-2026-12-07.md` — this report.

## Validation

- Read `AGENTS.md` and the installed Next.js 16.4.5 metadata, robots, and Route Handler guides before editing.
- `pnpm check`: **passed** (Oxlint and Oxfmt).
- Vale on both edited articles: **0 errors, 0 warnings, 0 suggestions**.
- Full `vale --minAlertLevel=error content/`: **1 unrelated existing error** at `content/docs/api/mcp.mdx:58:72` (“Use `Waitlyze` instead of `waitlyze`”); that file was not changed.
- `pnpm build`: **passed**, 402 static pages generated. Build-only placeholder values were used for required environment fields; no production credentials were read or written.
- Local dev-server checks: the edited articles, `/docs/integrations`, `/site-map`, `/sitemap.xml`, and `/robots.txt` returned **200**. The integrations alias canonicalizes to `/docs/integrations/overview`.
- Existing warnings remain: Node 26 is outside the repo's declared Node 24 engine; Cloudflare Durable Object bindings, CSS `::highlight`, and a broad Turbopack file pattern were reported by the production build.
- The original dirty checkout was left untouched. These changes are being raised for review; no deployment was performed.

## Sources

- Google Search Console MCP: fixed-period comparison, page/query data, URL Inspection, and sitemap details.
- Bing Webmaster JSON API: feeds, crawl stats/issues, query/page stats, rank/traffic stats, URL information, and sitemap submission.
- Firecrawl: site map, owned-page scrapes, result-page comparisons, and official pricing/crawler documentation.
- [NextMe: waitlist apps compared](https://nextmeapp.com/blog/waitlist-and-queue-management/best-waitlist-apps-compared/)
- [ScanQueue: waitlist apps compared](https://scanqueue.com/blog/best-waitlist-apps)
- [LaunchList: waitlist software comparison](https://getlaunchlist.com/compare)
- [Flowjam: waitlist landing page examples](https://www.flowjam.com/blog/waitlist-landing-page-examples-10-high-converting-pre-launch-designs-how-to-build-yours)
- [Ploy: waitlist landing page examples](https://ploy.ai/blog/waitlist-landing-page-examples)
- [Google Search: AI features](https://developers.google.com/search/docs/appearance/ai-features)
- [Google-Extended](https://developers.google.com/crawling/docs/google-extended)
- [OpenAI crawlers](https://developers.openai.com/api/docs/bots)
- [Anthropic crawlers](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler)
- [Perplexity crawlers](https://docs.perplexity.ai/docs/resources/perplexity-crawlers)
- [LaunchList pricing](https://getlaunchlist.com/pricing)
- [GetWaitlist pricing](https://getwaitlist.com/pricing)
- [Waitlister pricing](https://waitlister.me/pricing)
- [KickoffLabs pricing](https://kickofflabs.com/pricing/)
- [Prefinery pricing](https://www.prefinery.com/pricing)
- [Viral Loops pricing](https://viral-loops.com/pricing)
- [MojeekBot guidance](https://www.mojeek.com/bot.html)
- [Mojeek: crawling and webmaster](https://community.mojeek.com/t/crawling-and-webmaster/215)
- [Mojeek: indexing a site](https://community.mojeek.com/t/indexing-my-site-on-mojeek/2170)
