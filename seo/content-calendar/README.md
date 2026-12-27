---
title: Waitlyze 30-day content calendar
date: 2026-12-27
tags:
  - content-sprint
  - waitlyze-blog
  - seo
  - aeo
  - geo
  - moc
---

# Waitlyze 30-day content calendar (Dec 28, 2026 to Jan 26, 2027)

This folder is an **Obsidian-compatible vault**. Open `seo/content-calendar/` as a vault in Obsidian, or browse the Markdown directly. Notes use YAML frontmatter, wikilinks, checkboxes, and local infographic previews. No plugins are required.

**What is here**

- [[content-calendar]] - the 30-day schedule, weekly themes, PR mapping, and publishing mechanics.
- [[keyword-map]] - primary/secondary keywords, intent, tags, AEO/GEO design, and cannibalization checks.
- [[competitor-research]] - live competitor content research from December 27, 2026.
- [[research/verified-sources|Verified sources]] - every external citation with day and verification date.
- `days/` - one working note per article with brief, outline, links, visual, and checklist.
- `assets/infographics/` - vault preview copies of the 30 SVGs (canonical files live in `public/blog/<slug>/infographic.svg`).

## At a glance

| Item                | Value                                                                                |
| ------------------- | ------------------------------------------------------------------------------------ |
| Publication window  | 2026-12-28 to 2027-01-26 (30 consecutive days)                                       |
| Cadence             | 1 article per day at 09:00 UTC                                                       |
| Total articles      | 30 (26 mapped to open content issues, 4 gap pieces)                                  |
| Infographics        | 30 original SVG graphics, one per article                                            |
| Avg. article length | about 1,250 words                                                                    |
| PR structure        | 1 calendar/research PR + 5 weekly content PRs stacked in order                       |
| Verification        | links checked, Vale prose errors 0, Oxlint/Oxfmt clean, live dev-server render check |

## How publishing works

Each article is an MDX file in `content/blog/<slug>.mdx` with a future date such as `2027-01-12T09:00:00Z`. The blog code (`src/lib/blog-source.js`) filters out posts whose date is later than the current time. On the scheduled date the post becomes visible automatically, and the listing, tag pages, sitemap, RSS feed, and `/og/blog/<slug>` image update on hourly revalidation.

No manual publish step is required after the PRs are merged. If you need to change a scheduled date, edit the `date:` line in the MDX frontmatter and update the matching daily note.

## PR and merge order

| Order | Branch                         | Contents                                    | Base            |
| ----: | ------------------------------ | ------------------------------------------- | --------------- |
|     1 | `feat/content-30-day-calendar` | This vault + accepted Vale vocabulary terms | `main`          |
|     2 | `feat/content-week-1`          | Days 1-6: articles + 6 SVGs                 | calendar branch |
|     3 | `feat/content-week-2`          | Days 7-12: articles + 6 SVGs                | week 1 branch   |
|     4 | `feat/content-week-3`          | Days 13-18: articles + 6 SVGs               | week 2 branch   |
|     5 | `feat/content-week-4`          | Days 19-24: articles + 6 SVGs               | week 3 branch   |
|     6 | `feat/content-week-5`          | Days 25-30: articles + 6 SVGs               | week 4 branch   |

Weekly PRs are stacked so each diff contains only its six articles and six SVGs. Merge them in order. Each PR body includes `Closes #<issue>` for its issue-backed articles. Do not squash-merge out of order without rebasing.

## Weekly schedule

### Week 1: Trust, decision frameworks, and waitlist foundations (Dec 28 to Jan 2)

Branch: `feat/content-week-1` | PR base: `main`

- 2026-12-28 - [[days/2026-12-28-referral-fraud-prevention-checklist|Referral Fraud Prevention Checklist for Waitlists]] - referral fraud prevention (#159)
- 2026-12-29 - [[days/2026-12-29-waitlist-vs-preorder-vs-private-beta|Waitlist vs Pre-Order vs Private Beta: Which First?]] - waitlist vs pre-order (#160)
- 2026-12-30 - [[days/2026-12-30-launch-email-templates-waitlist-segments|Launch Email Templates for Each Waitlist Segment]] - waitlist launch email templates (#162)
- 2026-12-31 - [[days/2026-12-31-waitlist-strategy-by-launch-type|Waitlist Strategy by Launch Type: 7 Playbooks]] - waitlist strategy by launch type (#163)
- 2027-01-01 - [[days/2027-01-01-waitlist-page-teardown-examples|Waitlist Page Teardown: 3 Original Examples]] - waitlist page teardown (#164)
- 2027-01-02 - [[days/2027-01-02-referral-waitlist-go-to-market-strategy|Referral Waitlist GTM Strategy: Why Start First]] - referral waitlist strategy (#166)

### Week 2: Audience research, GTM, and referral examples (Jan 3 to Jan 8)

Branch: `feat/content-week-2` | PR base: `feat/content-week-1`

- 2027-01-03 - [[days/2027-01-03-find-early-adopters-before-launch|How to Find Early Adopters Before Launch]] - how to find early adopters (#167)
- 2027-01-04 - [[days/2027-01-04-what-is-referral-marketing|What Is Referral Marketing? How It Fits Waitlists]] - what is referral marketing (#168)
- 2027-01-05 - [[days/2027-01-05-post-launch-campaign-ideas|9 Post-Launch Campaign Ideas to Keep Momentum]] - post-launch marketing ideas (#169)
- 2027-01-06 - [[days/2027-01-06-b2b-referral-program-guide|How to Build a B2B Referral Program That Works]] - B2B referral program (#170)
- 2027-01-07 - [[days/2027-01-07-referral-marketing-examples|7 Referral Marketing Examples and What Worked]] - referral marketing examples (#171)
- 2027-01-08 - [[days/2027-01-08-startup-pre-launch-marketing-strategy|Startup Pre-Launch Marketing Strategy That Works]] - pre-launch marketing strategy (#172)

### Week 3: Launch evidence, statistics, MVPs, and email operations (Jan 9 to Jan 14)

Branch: `feat/content-week-3` | PR base: `feat/content-week-2`

- 2027-01-09 - [[days/2027-01-09-waitlist-first-product-launch-strategy|Waitlist First, Ship Second: Launch Strategy]] - product launch strategy (#173)
- 2027-01-10 - [[days/2027-01-10-coming-soon-page-examples|Coming Soon Page Examples and What to Copy]] - coming soon page examples (#174)
- 2027-01-11 - [[days/2027-01-11-waitlist-and-product-launch-statistics|Waitlist and Product Launch Statistics (2026)]] - waitlist statistics (#175)
- 2027-01-12 - [[days/2027-01-12-mvp-examples-what-they-tested|MVP Examples: What Each One Actually Tested]] - MVP examples (#176)
- 2027-01-13 - [[days/2027-01-13-email-marketing-mistakes-waitlist|Email Marketing Mistakes to Avoid on a Waitlist]] - email marketing mistakes (#177)
- 2027-01-14 - [[days/2027-01-14-waitlist-email-metrics|Waitlist Email Metrics That Actually Matter]] - waitlist email metrics (#178)

### Week 4: Engagement, definitions, and famous referral breakdowns (Jan 15 to Jan 20)

Branch: `feat/content-week-4` | PR base: `feat/content-week-3`

- 2027-01-15 - [[days/2027-01-15-engage-retain-waitlist-subscribers|How to Engage and Retain Waitlist Subscribers]] - engage waitlist subscribers (#179)
- 2027-01-16 - [[days/2027-01-16-waitlisted-what-it-means|Waitlisted: What It Means and What to Do Next]] - waitlisted meaning (#180)
- 2027-01-17 - [[days/2027-01-17-airbnb-referral-program-breakdown|Airbnb Referral Program Breakdown: What to Copy]] - Airbnb referral program (#181)
- 2027-01-18 - [[days/2027-01-18-morning-brew-referral-program-breakdown|Morning Brew Referral Program Breakdown]] - Morning Brew referral program (#182)
- 2027-01-19 - [[days/2027-01-19-dropbox-referral-program-breakdown|Dropbox Referral Program Breakdown: 500 MB Loop]] - Dropbox referral program (#183)
- 2027-01-20 - [[days/2027-01-20-newsletter-referral-program-guide|Newsletter Referral Program Guide: Grow Subscribers]] - newsletter referral program (#184)

### Week 5: AI page builders, Framer, migration, embeds, deliverability, and intake (Jan 21 to Jan 26)

Branch: `feat/content-week-5` | PR base: `feat/content-week-4`

- 2027-01-21 - [[days/2027-01-21-best-ai-landing-page-builders|Best AI Landing Page Builders and Where Signups Go]] - AI landing page builder (#186)
- 2027-01-22 - [[days/2027-01-22-framer-website-examples|Framer Website Examples and What to Copy]] - Framer website examples (#187)
- 2027-01-23 - [[days/2027-01-23-migrate-google-forms-to-waitlist|How to Migrate Google Forms to a Waitlist]] - migrate Google Forms to waitlist (gap)
- 2027-01-24 - [[days/2027-01-24-embed-waitlist-form-framer-webflow-wordpress|Embed a Waitlist Form in Framer, Webflow & WordPress]] - embed waitlist form Framer (gap)
- 2027-01-25 - [[days/2027-01-25-waitlist-email-deliverability-checklist|Waitlist Email Deliverability Checklist (SPF, DKIM, DMARC)]] - waitlist email deliverability (gap)
- 2027-01-26 - [[days/2027-01-26-waitlist-form-vs-survey|Waitlist Form vs Survey: Choose the Right Intake]] - waitlist form vs survey (gap)

## Editorial standards used

- **Useful before promotional:** every post gives a checklist, table, copy block, workflow, or formula before a product mention.
- **Answer-first (AEO/GEO):** bold direct answer in the first paragraph, a TLDR block rendered by the template, 4 concise FAQs per article, question-shaped headings, and one original infographic.
- **Human, non-repetitive:** each piece targets a distinct intent with unique examples and links only to relevant pages. No invented statistics or customer outcomes.
- **Source integrity:** external claims link to primary or named secondary sources; repeated claims without a primary source are labeled.
- **Brand accuracy:** product claims follow the Waitlyze SSOT (Free plan with 500 visible responses per UTC month and unlimited collection, Pro $15/mo or $119/yr, BYO verified sender, verified referrals, no automatic reward fulfillment, no default shared sender).
- **House style:** no exclamation points, no spaced em dashes, brand casing enforced by Vale (`Waitlyze`, `Next.js`, `GitHub`, `YouTube`), no raw braces in MDX prose.

## Maintenance and refresh cadence

- **Monthly:** review Search Console queries and update titles/descriptions that earn impressions but low CTR.
- **Quarterly or before major launches:** re-check competitor pages, live Framer examples, AI builder pages, and external citations in [[research/verified-sources]].
- **When product behavior changes:** update pricing, plan limits, sender requirements, and integration steps across any affected day notes and articles in the same PR.
- **Watch cannibalization:** use [[keyword-map]] before adding new posts; update an existing article and its `updated` frontmatter instead of publishing a near-duplicate.

## Status legend

- `scheduled`: article and infographic exist in the content PR, waiting for merge/date.
- `published`: merged and the scheduled date has passed.
- `refresh`: needs an update after data or product changes.
