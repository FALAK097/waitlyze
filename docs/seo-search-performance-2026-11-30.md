# Weekly SEO/AEO/GEO and Mojeek discovery review — 2026-11-30

## Executive summary

- The Google Search Console MCP compared **November 1–28** with **October 4–31**. Waitlyze’s page rows totalled **3 clicks / 776 impressions** (0.39% CTR) in the latest complete period; the preceding period had no page impressions. The impression-weighted page position was 34.7.
- The most relevant content opportunities are milestone referral programs (**51 page impressions; 41 query impressions**), waitlist email templates (**67 page impressions; 30 query impressions**), and waitlist landing page examples (**61 page impressions; 23 query impressions**). All three pages have zero clicks and positions from 23.8 to 32.9, so the aim is stronger intent matching—not a claim that snippets alone will move them to page one.
- GSC URL Inspection passed for all three pages. Google’s sitemap has **107 URLs**, was downloaded on November 30, and has no errors or warnings.
- Bing’s sitemap feed was one URL behind GSC’s live sitemap count (**106 vs. 107**). The live sitemap was resubmitted through Bing’s `SubmitFeed` API and accepted with HTTP 200; the feed now shows `Pending` while Bing refreshes it.
- Mojeek’s search endpoint presented an Altcha challenge, so no conclusion is drawn from its search results. Robots rules and server-rendered pages allow MojeekBot to fetch public content. A human-readable site map and supporting metadata fixes have been added locally.

## Google Search Console

Property: `sc-domain:waitlyze.com`

| Period   | Clicks | Impressions |   CTR | Impression-weighted page position |
| -------- | -----: | ----------: | ----: | --------------------------------: |
| Nov 1–28 |      3 |         776 | 0.39% |                              34.7 |
| Oct 4–31 |      0 |           0 |     — |                                 — |

The query report returned **502 impressions** across visible queries; this is lower than the page total because Search Console suppresses some low-volume queries.

The earlier handoff snapshot reported 670 impressions / 3 clicks for this window. A later GSC MCP pull returned 776 / 3; this report uses the later page-row result because recent Search Console data can be reconciled.

### Evidence-backed page and query priorities

| Page                                     | Clicks | Impressions | CTR | Avg. position | Matching query evidence                                         |
| ---------------------------------------- | -----: | ----------: | --: | ------------: | --------------------------------------------------------------- |
| `/blog/milestone-referral-program-guide` |      0 |          51 |  0% |          23.8 | `milestone referral program`: 41 impressions, position 26.3     |
| `/blog/waitlist-email-templates`         |      0 |          67 |  0% |          26.4 | `waitlist email template`: 30 impressions, position 22.7        |
| `/blog/waitlist-landing-page-examples`   |      0 |          61 |  0% |          32.9 | `waitlist landing page examples`: 23 impressions, position 25.6 |

The landing-page query is just below the 25-impression query threshold, but its page has 61 impressions and the query wording directly matches the article. These three pages were selected because they are the strongest content-specific clusters, not because they already rank near page one.

### Changed article inspection and sitemap

All three inspected URLs are **submitted and indexed**, with rich-results checks passing and no reported issues:

| Page                                     | GSC result                | Last crawled |
| ---------------------------------------- | ------------------------- | ------------ |
| `/blog/milestone-referral-program-guide` | Indexed; breadcrumbs pass | Nov 26       |
| `/blog/waitlist-email-templates`         | Indexed; breadcrumbs pass | Nov 29       |
| `/blog/waitlist-landing-page-examples`   | Indexed; breadcrumbs pass | Nov 28       |

- Sitemap: `https://waitlyze.com/sitemap.xml`
- Status: not pending; **107 URLs**
- Last downloaded: **2026-11-30 03:27**
- Errors / warnings: **0 / 0**

The `/site-map` route and article metadata changes in this worktree are not live, so they were not submitted to Google or IndexNow.

## Bing Webmaster and IndexNow

The Bing Webmaster JSON API path established in the prior T3 search-performance thread was reused without writing the credential to any report or repository.

| API area                         | Result                                                                                                         |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `GetFeeds` before submission     | Live sitemap successful, **106 URLs**, last crawled Nov 27                                                     |
| `SubmitFeed`                     | Submitted `https://waitlyze.com/sitemap.xml` on Nov 30; **HTTP 200**                                           |
| `GetFeeds` after submission      | Feed is `Pending`; Bing still reports its previous 106-URL snapshot while processing                           |
| Latest `GetCrawlStats` (Nov 29)  | 23 pages crawled; 16 in index; 20 HTTP 2xx; 0 HTTP 4xx/5xx; 0 crawl errors or robots blocks                    |
| `GetCrawlIssues`                 | Empty                                                                                                          |
| `GetQueryStats` / `GetPageStats` | Sparse Nov 27 data: 8 impressions across visible query/page rows, 0 clicks                                     |
| `GetRankAndTrafficStats`         | 9 impressions and 0 clicks across the returned Nov 21–28 daily rows                                            |
| `GetUrlInfo`                     | Records exist for milestone and email-template pages; no record was returned for the landing-page examples URL |

Bing’s sparse URL information is not evidence that GSC-indexed pages are unavailable; Google confirms all three are indexed. The one-URL feed difference made a fresh live sitemap submission appropriate. No IndexNow URLs were submitted because all changes in this worktree are still local.

## Mojeek discovery check

- Firecrawl mapped **108 URLs**, including the XML sitemap itself. The sitemap contains 107 page URLs, matching GSC’s current sitemap count.
- MojeekBot user-agent requests to the homepage and the three priority articles returned **200 HTML**. Each has a canonical URL and `index, follow` metadata.
- `robots.txt` allows public pages and disallows only private/application paths; the XML sitemap responds with 200.
- Production `/site-map` currently returns **404**. The added route and footer link are local changes and have not been deployed.
- Direct Mojeek searches for `site:falakgala.dev portfolio` and `site:waitlyze.com waitlist` returned an Altcha verification challenge through Firecrawl and HTTP 403 through a plain request. The search result state could not be observed, so this report does not claim that Mojeek has no results.
- Mojeek’s webmaster community says sites are discovered automatically, has no manual submission route, and recommends prominent, genuine links. The HTML site map improves the site’s own link graph but does not guarantee Mojeek inclusion.

## Live result research and copy review

### 1. Milestone referral programs

GSC’s `milestone referral program` query has 41 impressions. Current results include GrowSurf’s milestone template, LaunchList’s definition of milestone rewards, and referral-program guidance from ReferralCandy and KickoffLabs. These pages lead with a direct definition, tier thresholds, or practical examples. Waitlyze already has original advice on achievable thresholds, confirmed referrals, fraud checks, measurement, FAQs, and links to its referral guides. The description now starts with the definition and accurately previews its existing 3/5/10-referral examples; no broad rewrite was needed.

### 2. Waitlist email templates

GSC reports 30 impressions for `waitlist email template` and 67 for the article. Current results from Waitlister, LaunchList, GetWaitly, and Prefinery emphasize copyable messages, subject lines, and cadence. Waitlyze already provides seven original templates with subject lines and links to a separate sequence guide. The old description promised referral reminders and timing not represented by the seven sections, and the FAQ said every email should contain a referral link even though the feedback and sneak-peek templates omit one. The description, summary, rule, and FAQ now accurately distinguish emails whose goal is sharing from messages that need one other action.

### 3. Waitlist landing page examples

GSC reports 23 impressions for `waitlist landing page examples` and 61 for the article. Current results mix SaaS page galleries, design examples, and guides to waitlist page elements. Waitlyze’s article is a useful set of **10 patterns**, not a catalogue of named real launches. Its former description claimed the patterns were “from real launches”; that unsupported claim has been removed. The new description accurately previews the single-promise through referral thank-you patterns and when to use them.

## Local changes

- `src/app/site-map/page.jsx`: adds a directory of public product pages, tools, templates, alternatives, guides, indexable topics, documentation, and discovery resources.
- `src/app/sitemap.js`: includes the new route with its own November 30 modification date; existing marketing-page dates are unchanged.
- `src/components/landing/public-shell.jsx`: links to the human-readable site map from the public footer.
- `content/blog/milestone-referral-program-guide.mdx`: makes the snippet answer the query directly and records the edit date.
- `content/blog/waitlist-email-templates.mdx`: corrects the snippet and aligns its summary, rule, and FAQ with the actual examples.
- `content/blog/waitlist-landing-page-examples.mdx`: removes the unsupported “real launches” claim and describes the patterns actually on the page.

No keyword stuffing, competitor text, unsupported performance claims, or unnecessary page rewrite was added.

## Validation

- Read `AGENTS.md` and installed Next.js **16.4.5** layouts/pages and sitemap documentation before editing.
- `pnpm lint`: passed.
- `pnpm format:check`: passed across 665 files.
- `pnpm build`: passed; **279/279** static pages generated. The first build attempt had no environment values and stopped at the repository’s required environment validation. The successful build used temporary, non-production placeholders only; no production credentials were read or written.
- Local production-server check: `/site-map`, `/sitemap.xml`, and the three edited blog pages returned **200**. The sitemap contains **108** URLs including the new site map; the three descriptions render as intended.
- Existing environment/build warnings remain: project expects Node 24 while this shell uses Node 26; Next/Cloudflare binding, CSS `::highlight`, and broad Turbopack file-pattern warnings were unchanged.
- `git diff --check`: passed. No commit, push, deployment, or pull request was made.

## Sources

- Google Search Console MCP: fixed-period comparison, page/query data, sitemap details, and batch URL inspection.
- Bing Webmaster API: feeds, crawl stats/issues, query/page stats, rank/traffic stats, URL information, and sitemap submission.
- Firecrawl: live site map, the three priority-page scrapes, and current result-page research.
- [GrowSurf milestone referral template](https://growsurf.com/templates/milestone-reward-referral-program-template/)
- [LaunchList milestone rewards](https://getlaunchlist.com/glossary/milestone-rewards)
- [ReferralCandy reward-tier guidance](https://www.referralcandy.com/blog/how-many-reward-tiers-should-your-referral-program-have/)
- [Waitlister email templates](https://waitlister.me/growth-hub/blog/waitlist-email-templates)
- [LaunchList email examples](https://getlaunchlist.com/templates/emails)
- [GetWaitly email templates](https://getwaitly.com/blog/waitlist-email-template-examples)
- [Figma SaaS waitlist examples](https://www.figma.com/community/file/1446198394456485854/saas-waitlist-landing-page-examples)
- [Flowjam waitlist landing page examples](https://www.flowjam.com/blog/waitlist-landing-page-examples-10-high-converting-pre-launch-designs-how-to-build-yours)
- [Mojeek: crawling and webmaster](https://community.mojeek.com/t/crawling-and-webmaster/215)
- [Mojeek: indexing my site](https://community.mojeek.com/t/indexing-my-site-on-mojeek/2170)
- [Mojeek content policy](https://www.mojeek.com/about/content/)
