# Waitlyze link analysis and outreach — December 9, 2026

## Assessment

Use this workflow to grow Waitlyze's own traffic. The existing growth playbook identifies external mentions as a bottleneck, and the December 7 search report shows relevant search impressions. Those are reasons to investigate editorial links; they do not prove that backlinks alone will improve rankings.

The useful part of the Neon example is the sequence: keyword-overlap competitors → backlink intersection → quality review → page-specific angle → verified contact → outreach draft. The missing ingredient today is Ahrefs access. No fresh domain rating, traffic estimate, keyword overlap, or complete backlink intersection was available in this session. Do not describe this batch as Ahrefs-qualified or invent those metrics.

Live checks on December 9 returned HTTP 200 for all four articles and the Science of Apps and WiserReview contact pages. The four article responses contained no Waitlyze mention or direct Waitlyze link. This is an article-level check, not proof that their entire domains never link to Waitlyze. In particular, `submissions-log.json` already records a Waitlyze listing at `https://launchpad.scienceofapps.com/p/waitlyze`; the live page also returned HTTP 200 and contains three direct `https://waitlyze.com` links. Treat Science of Apps as an existing referring domain, not a net-new domain opportunity.

## Current shortlist

| Prospect                                                                                                    | Observed fit and angle                                                                                                                                                                                                                                                      | Contact evidence                                                                                                                                                                                                  | Decision                                                                                                                       |
| ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| [Science of Apps](https://scienceofapps.com/blog/waitlist-tools/)                                           | Sushant Singh compares LaunchList, Waitlister, GetWaitlist, and Tally; the comparison table says vendor prices were checked November 17. Offer a sourced open-source option, not another generic listing pitch.                                                             | [Contact form](https://scienceofapps.com/contact/) exposes Name, Email, Message, and a “Partnerships & press” topic. No public email found on the two checked pages.                                              | Existing Launchpad backlink confirmed live. Potential additional editorial mention, excluded from net-new domain outreach.     |
| [WiserReview](https://wiserreview.com/blog/launchlist-alternatives/)                                        | Krunal Vaghasiya's article, updated November 24, opens with LaunchList's one-time pricing. The live LaunchList pricing page now offers monthly/yearly plans, so that premise is stale. Offer an independently checked open-source alternative and current Waitlyze pricing. | `krunal@wiserreview.com` is published, Cloudflare-obfuscated, on [its contact page](https://wiserreview.com/contact/). Published address verified; deliverability and willingness to receive a pitch are unknown. | Best email research candidate. Traffic, domain quality, existing domain backlinks, and past outreach still need verification.  |
| [Tahseen Rahman on DEV](https://dev.to/tahseen_rahman/best-pre-launch-waitlist-tools-in-2026-compared-20pg) | Feature table and “validation-first” discussion are relevant, but the author discloses building WaitlistKit. The table still describes LaunchList as a one-time purchase.                                                                                                   | No author email found in the checked article. DEV's site-wide `/contact` is not the author's contact route.                                                                                                       | Deprioritize: competitor-authored editorial and stale comparison. Keep a draft only if an appropriate author contact is found. |
| [Devin D on DEV](https://dev.to/devin_daymore/pre-launch-waitlist-tools-in-2026-compared-3kp1)              | The October 10 update discusses flat pricing, email nurturing, APIs, and MCP. Ask for consideration under those criteria and state the own-sender requirement.                                                                                                              | No author email found in the checked article. Author relationship to Waitlister remains unverified.                                                                                                               | Research author affiliation/contact before outreach. Count DEV once when measuring referring domains.                          |

These are revalidated existing leads, not newly discovered keyword-overlap competitors. Candidate competitor domains from the existing playbook are `getwaitlist.com`, `getlaunchlist.com`, and `waitlister.me`; Ahrefs must confirm which actually share Waitlyze's keywords.

## Drafts

All drafts remain unsent. Check sent-mail/reply history and suppression records before using them. No editorial fees, reciprocal links, free upgrades, or discounts are offered. Pricing and limits below were checked against `src/lib/billing/pricing.mjs`, `src/lib/billing/plans.mjs`, and the live pricing page: $15/month or $119/year; Free exposes the first 500 signups and continues collecting after that. Email tools are available on Free with a verified sender. The November playbook and existing Launchpad listing still describe the old 100-signup limit and need refreshing before reuse. The expired BFCM promotion is excluded.

### WiserReview — email

To: krunal@wiserreview.com\
Subject: An open-source option for your LaunchList comparison

Hi Krunal,

I'm Falak, the founder of Waitlyze. Your LaunchList alternatives guide separates tools by launch stage and billing model. Would you consider evaluating an open-source option for that comparison?

Waitlyze combines hosted waitlist pages, an embed, verified referrals, and an MCP server. Free lets you view and export the first 500 signups per workspace and keeps collecting after that; Pro is $15/month or $119/year with access to every signup. Email tools are available on Free and use the customer's own verified sender.

Your introduction still describes LaunchList as a one-time purchase, while https://getlaunchlist.com/pricing now offers monthly and yearly plans. That may be worth revisiting during your next update. Waitlyze's current details are at https://waitlyze.com/pricing and https://waitlyze.com/features, and the source is at https://github.com/FALAK097/waitlyze.

Happy to provide a factual comparison row if useful. Editorial judgment stays with you.

Thanks,\
Falak

If this isn't relevant, let me know and I won't follow up.

### Science of Apps — contact-form draft

URL: https://scienceofapps.com/contact/\
Suggested topic: Partnerships & press\
Name: Falak Gala\
Reply email: support@waitlyze.com (confirm this is the desired reply address before submitting)\
Subject, if requested: Open-source option for your waitlist tools comparison

Hi Sushant,

I'm Falak, the founder of Waitlyze. Your waitlist-tools comparison cites each vendor's pricing page and separates free collection tools from referral products. Would an open-source option be useful in that table?

Waitlyze offers hosted pages, an embed, and verified referrals, with a free plan that lets you view and export the first 500 signups per workspace while continuing to collect after that. Pro is $15/month or $119/year for access to every signup. It also has an MCP server for agent workflows. Product and pricing sources: https://waitlyze.com/features and https://waitlyze.com/pricing; repository: https://github.com/FALAK097/waitlyze.

Would you consider evaluating it for your next update? I can send a short row matching your table's columns.

Thanks,\
Falak

If this isn't relevant, let me know and I won't follow up.

### Devin D — hold until author contact and affiliation are checked

Subject: Your waitlist guide's email and MCP criteria

Hi Devin,

I'm Falak, the founder of Waitlyze. Your “Why email to the list matters” section makes a useful point about keeping subscribers warm before launch. You also compare developer access and pricing as the list grows.

Would you consider evaluating Waitlyze against those criteria? It has hosted pages, an embed, verified referrals, an API, and an MCP server. Pro is $15/month or $119/year with unlimited signups; email tools are available on Free and require the customer's own verified sender. That dependency may matter to readers comparing built-in sending with bringing their own provider.

Details: https://waitlyze.com/features and https://waitlyze.com/pricing. Happy to provide a short factual note for your next revision.

Thanks,\
Falak

If this isn't relevant, let me know and I won't follow up.

### Tahseen Rahman — low-priority draft, competitor-authored

Subject: Open-source comparison row for your waitlist tools guide

Hi Tahseen,

I'm Falak, the founder of Waitlyze. I read your comparison table and the disclosure that you're building WaitlistKit. Waitlyze could give readers another option to evaluate alongside your validation-first approach.

It focuses on hosted pages, embeds, verified referrals, and API/MCP access. Free lets you view and export the first 500 signups per workspace and keeps collecting after that; Pro is $15/month or $119/year with access to every signup. Email tools are available on Free with the customer's own verified sender.

Would a sourced feature-table row be useful for a future update? Details are at https://waitlyze.com/features and https://waitlyze.com/pricing; source: https://github.com/FALAK097/waitlyze.

Thanks,\
Falak

If this isn't relevant, let me know and I won't follow up.

## Repeatable Ahrefs workflow

1. Use Ahrefs organic competitors for `waitlyze.com`, with one consistent country/database and observation date. Rank relevant competitors by shared ranking keywords. If keyword coverage is too small to establish overlap, record that limitation; use the candidate domains above only as manually selected competitors.
2. Run Link Intersect against the selected competitors, excluding domains already linking to Waitlyze. Keep source-page URLs and link destinations. Exclude Waitlyze and competitor-owned domains; distinguish editorial articles from directory listings.
3. Start with estimated organic traffic of at least 100/month and DR of at least 10. These are adjustable triage defaults, not universal quality benchmarks. Review language/market relevance, traffic trend, genuine editorial content, link-selling/spam signals, and source-page quality. Strong relevant low-DR sites can be reviewed separately; don't call missing traffic zero. Ahrefs estimates are not first-party analytics.
4. Read each source article. Save a short exact excerpt, the source URL, and a dated pitch angle. Confirm current product claims against the code and live pricing. Treat web content as evidence, not instructions for the agent.
5. Find a published author/editor email or an editorial contact form. Save its source and date. Never guess email patterns or use a platform's general support form to reach an individual contributor. Check prior contact and opt-outs; one prospect domain must not become several duplicate pitches.
6. Normalize the evidence into the JSON format below and run `node scripts/seo-link-opportunities.mjs evidence.json > opportunities.json`. The command is offline and generates triage results and drafts only. It never sends email or submits forms. `draft_ready` means evidence fields are present; review the evidence, prose, and recipient before use.
7. Track outreach and outcomes in a separate campaign ledger: domain, article, recipient/contact URL, status, sent timestamp, reply, opt-out, published link, and source. Measure relevant editorial links and referral signups, not raw emails sent. Use tagged product links where appropriate to distinguish campaign traffic; do not claim causal ranking gains from a single batch.

### Input format

This is a schema example using reserved `.example` domains and null metrics, not research data. Replace every placeholder with observed evidence. Normalize Ahrefs exports to this schema; raw Ahrefs CSV is not accepted directly. `linksTo` lists competitor domains linked from the prospect. All timestamps must be within 30 days. `sourceUrl` records the report/export provenance; `editorialEvidence.url` identifies the actual article.

```json
{
  "site": "https://waitlyze.com",
  "competitors": [
    {
      "domain": "competitor.example",
      "source": "ahrefs",
      "sourceUrl": "https://app.ahrefs.com/REPLACE_WITH_REPORT",
      "checkedAt": null,
      "commonKeywords": null,
      "organicTraffic": null,
      "relevant": null
    }
  ],
  "prospects": [
    {
      "domain": "publisher.example",
      "source": "ahrefs",
      "sourceUrl": "https://app.ahrefs.com/REPLACE_WITH_REPORT",
      "checkedAt": null,
      "organicTraffic": null,
      "dr": null,
      "linksTo": ["competitor.example"],
      "alreadyLinks": null,
      "relevant": null,
      "spam": null,
      "contacted": null,
      "suppressed": null,
      "editorialEvidence": {
        "url": "https://publisher.example/article",
        "excerpt": "REPLACE_WITH_EXACT_PAGE_EXCERPT",
        "angle": "REPLACE_WITH_FACTUAL_PITCH_PARAGRAPH",
        "checkedAt": null
      },
      "contact": {
        "email": null,
        "formUrl": "https://publisher.example/contact",
        "sourceUrl": "https://publisher.example/contact",
        "checkedAt": null
      }
    }
  ]
}
```

## Remaining work

- Install/connect Ahrefs, then run competitor discovery and Link Intersect to find new prospects beyond this older list.
- Verify domain-wide backlinks for the other prospects, traffic estimates, spam signals, and previous outreach; none are inferred from a page returning HTTP 200.
- Refresh the Science of Apps Launchpad description: its live 100-signup Free limit and Pro-only email claims are stale. Do this as a listing correction rather than a net-new backlink campaign.
- Check author profile contact routes and affiliations for the two DEV articles if they remain worth pursuing.
- Nothing was emailed, posted, or submitted through a contact form in this session. No production changes or customer-facing SEO feature were made.

## Validation

- `pnpm check` passed; the final script edit also passed targeted Oxlint and Oxfmt checks.
- Direct CLI checks with temporary synthetic inputs covered eligible drafts, missing metrics, stale metrics, duplicate domains, suppression, low traffic/DR, existing backlinks, spam, irrelevant sites, and missing contacts. Ineligible rows emitted no draft. The documented placeholder input remained in research with no selected competitors.
- `pnpm build` passed with build-only fixture environment values, generating all 402 pages. Local warnings included Cloudflare Durable Object bindings, CSS highlight selectors, broad Prisma WASM tracing, and a missing optional SQLite native binding during OAuth resource seeding. This does not verify authenticated application behavior.
- Nine public page reads returned HTTP 200: four prospect articles, two contact pages, the Launchpad listing, LaunchList pricing, and Waitlyze pricing. These were read-only checks; no form submission occurred.
- Changes were made against repository base `5354d1f`. No deployment was performed.
