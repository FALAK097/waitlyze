# Waitlyze content quality audit — December 9, 2026

## Scope and baseline

Reviewed all 21 blog posts in `content/blog`, the shared blog article template, and signup verification documentation. This pass concerns Waitlyze; no other product domain was provided in the conversation.

With user approval, submitted `https://waitlyze.com` and the public business address `support@waitlyze.com` to [Manicule Slop Audit](https://manicule.com/tools/slop-audit). Its notice says it fetches public blog text and sends that text to an AI model. The completed [baseline report](https://manicule.com/tools/slop-audit/r/3d700c79-6b6a-4564-9948-ae368a85d255) was observed on December 9, 2026, around 16:11 UTC:

| Result                          |       Baseline |
| ------------------------------- | -------------: |
| Posts assessed                  |             21 |
| Site score                      |         47/100 |
| Posts labeled “at risk”         |             14 |
| Keep / improve / merge / remove | 1 / 20 / 0 / 0 |
| Missing-author flags            |             21 |
| Expertise-not-shown flags       |             19 |
| Incomplete flags                |             16 |
| Unsourced-claims flags          |             15 |
| No-visuals flags                |             17 |

These are Manicule's judgments, not Google's scores or a prediction of ranking loss. This audit does not establish AI authorship, confirm an announced core update, or prove that an update affected Waitlyze. No post was removed or merged based on a detector score.

Manicule says results are kept for 24 hours before a new audit runs fresh. The baseline assessed the live site before these local changes. No improved score or ranking outcome is claimed.

## Findings checked against the site

- **Valid:** The metrics guide gave conflicting, unsourced conversion and engagement benchmarks. The Next.js guide claimed a 40% social-preview lift, an automatic ranking penalty, and incorrect good Core Web Vitals thresholds. The acquisition guide promised 1,000 signups in four to eight weeks without evidence.
- **Valid:** The “famous launches” post named no launches, sources, or results. Its title promised case studies while the body gave general advice.
- **Valid:** Several posts asserted performance outcomes without evidence, treated configurable double opt-in as universal, or omitted the distinction between draft placeholders and supported email variables.
- **Needs qualification:** Team authorship does exist. The live metrics page visibly said “By Waitlyze Team,” and its source had author metadata and an organization reference. The real improvement is a linked identity and clearer accountability, not inventing a personal author or experience claim.
- **Rejected as a blanket claim:** Manicule repeatedly said headings were replaced by “Copy Anchor Link.” Browser inspection of the live metrics page showed the real heading text, working section links, and a separate copy-anchor button. The local MDX also contains the real headings. This appears to be extraction noise; no site-wide heading rewrite was justified.
- **Needs qualification:** Some pages already include contextual interactive tools and charts. A no-visuals flag is not sufficient reason to add decorative stock imagery or fake screenshots. Real workflow illustrations and first-party evidence remain useful follow-up work.

## Changes made

The shared article template now links the Waitlyze Team byline to `/about`, includes the organization name and profile URL in author metadata, and explains that product behavior can be checked in the documentation and public source. It does not assign unverified personal authorship or claim hands-on competitor testing.

| Article                    | Decision and concrete action                                                                                                                                                                                                                        |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Waitlist metrics           | Rewritten: removed invented benchmarks, added labeled arithmetic examples, explained the actual dashboard K-factor proxy, cohort and attribution limits, and unreliable open tracking.                                                              |
| Famous launch case studies | Reframed as launch-planning patterns under the existing URL. Removed anonymous historical claims and added explicitly illustrative scenarios and decision checks. Real case studies still require primary sources and permission for customer data. |
| First 1,000 signups        | Removed the unsupported four-to-eight-week promise and overnight-results language. Clarified one-generation referral arithmetic versus continuing compounding and treated directory traffic as uncertain.                                           |
| Next.js SEO guide          | Corrected Server/Client Component rendering claims, published Core Web Vitals thresholds, and unsupported CTR/ranking promises. Marked code copy as illustrative and added primary-source references.                                               |
| Landing page SEO           | Removed a fictional four-second ranking cutoff. Added a worked waitlist example, implementation checks, and current Google guidance about AI features and FAQ rich-result removal.                                                                  |
| Common mistakes            | Removed the claim that mobile problems halve conversion. Qualified field-count advice and replaced open-only list pruning with consent, suppression, and engagement review.                                                                         |
| Milestone referrals        | Distinguished recurring per-referral rewards from a one-time reward, removed a time-to-first-reward claim, replaced an unlinked issue reference with shipped documentation, and stated fulfillment ownership.                                       |
| Social proof               | Removed the claim that founder notes necessarily outperform newsletters. Qualified causal interpretation and open-rate measurement.                                                                                                                 |
| Landing page checklist     | Qualified universal field-count and mobile-traffic assertions.                                                                                                                                                                                      |
| Landing page patterns      | Retitled to match pattern guidance rather than promising proven converting examples; disclosed that these are not measured customer winners.                                                                                                        |
| Software comparison        | Explicitly labeled the method as published-plan comparison, not hands-on testing of all products, and clarified one custom domain per waitlist. Existing vendor price dates were preserved.                                                         |
| How to build a waitlist    | Explained that the confirmation flow assumes double opt-in is enabled and that disabling it marks new signups verified without proof of address access.                                                                                             |
| Referral mechanics         | Clarified verified-record eligibility versus an actual confirmation click when double opt-in is disabled.                                                                                                                                           |
| Email templates            | Distinguished manual draft placeholders from supported Waitlyze variables, added preview/test-send guidance, and replaced a blanket early-access promise with a field the sender must substantiate.                                                 |
| UTM tracking               | Retained its useful parameter tables and measurement limits; Manicule's sole “keep” post. Receives the shared attribution improvement.                                                                                                              |
| Waitlist duration          | Retained the readiness-based timeline and delay guidance. Follow-up: add a real, permissioned cohort timeline rather than an invented “ideal” duration.                                                                                             |
| Startup validation         | Retained the evidence ladder and experiment plan. Follow-up: add a real experiment with its decision and limitations.                                                                                                                               |
| Launch-day playbook        | Retained stop conditions and activation measurement. Follow-up: document a real access-wave example and support capacity.                                                                                                                           |
| Referral reward tiers      | Retained explicitly illustrative thresholds, cost model, and fulfillment boundaries. Follow-up: include a real campaign's fulfillment workflow.                                                                                                     |
| Email sequence             | Retained cadence suggestions and consent controls. Follow-up: measure a real sequence rather than presenting a universal optimal cadence.                                                                                                           |
| Robots.txt guide           | Retained the sourced crawler-role distinctions and indexing caveats. Follow-up: add a dated, reproducible crawl-response check for an actual Waitlyze page.                                                                                         |

The signup-flow documentation also now explains configurable double opt-in. Substantive article edits received updated dates; unrelated post dates were not refreshed. Public routes and existing SEO/outreach work were preserved.

## Evidence still needed

1. **Real workflow visuals:** Capture a published demo waitlist, builder settings, confirmation flow, and email preview with test data. Explain the task each image demonstrates; do not substitute decorative images for evidence.
2. **Permissioned customer or founder examples:** Record product/audience, campaign dates, source mix, signup definitions, raw counts, outcomes, and limitations. Obtain approval before publishing identifiable customer information. Do not turn scenario values into “benchmarks.”
3. **Named editorial responsibility:** Confirm who actually wrote or reviewed an article before adding a personal byline, biography, or experience claim. The team attribution remains truthful in the meantime.
4. **Overlap review with performance data:** Keep the distinct jobs of email templates versus cadence, referral mechanics versus tier design, and page patterns versus a checklist. Consider consolidation only if search intent and performance evidence support it; no blanket merges or deletions are recommended here.
5. **After publication:** Inspect the changed live pages and Search Console query/page trends over comparable windows. A score change or a coincident ranking change alone does not prove causation. Manicule's cached baseline will not reflect unpublished changes.

## Sources checked

- [Google: helpful, reliable, people-first content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content)
- [Google: AI optimization guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)
- [Google: FAQ rich-result removal](https://developers.google.com/search/updates#removing-faq-rich-result) — the old FAQ documentation redirects here; Search no longer shows that rich-result feature.
- [Core Web Vitals](https://web.dev/articles/vitals) — good LCP ≤2.5s, INP ≤200ms, CLS ≤0.1, assessed at the seventy-fifth percentile of visits.
- [Apple: Mail Privacy Protection](https://support.apple.com/guide/iphone/use-mail-privacy-protection-iphf084865c7/ios)
- Installed Next.js 16.4.5 guides for Server/Client Components, ImageResponse, and JSON-LD.
- Repository implementation: `src/lib/analytics/waitlist-analytics.mjs`, `src/lib/campaigns/form-rules.mjs`, `src/lib/campaigns/signups.mjs`, and `src/lib/email/variables.mjs`.

## Delivery status

The changes in this branch require publication before a new live audit can measure them. The external baseline is complete; further real customer evidence is a follow-up, not something this pass claims to have produced. No paid cleanup service was purchased and no social post was shared.

## Validation

- `pnpm check` passed: Oxlint and Oxfmt.
- Final `pnpm build` passed and generated 402 pages. Confirmed that the production HTML includes the final email-template clarification. Build-only fixture values were used; warnings about Cloudflare Durable Objects, CSS highlight selectors, Prisma tracing, and a missing local SQLite native binding remain. Authenticated account behavior was not tested in this content pass.
- Vale passed for all 21 blog articles and the edited signup guide: zero errors. The full 90-file content check still reports one pre-existing capitalization error at `content/docs/api/mcp.mdx:70`; that file was not changed.
- Live dev-server checks returned HTTP 200 for all 14 edited articles, `/docs/signup-flow`, `/about`, `/blog`, `/sitemap.xml`, and `/rss.xml`.
- Five representative rendered articles also passed checks for real headings, an `/about` author link, organization author metadata, and the relevant revised copy.
- `git diff --check` passed. No unit-test files were added, in accordance with repository instructions.
