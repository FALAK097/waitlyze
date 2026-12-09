# Waitlyze buyer-question citation pilot — December 9, 2026

## What this can do

The useful opportunity is to get a relevant publisher to evaluate and describe Waitlyze in a source that buyers and answer engines already use. The publisher chooses whether to include it and where to link. An answer engine may later retrieve that page, name Waitlyze, and cite the page or Waitlyze directly. None of those steps is guaranteed by earning one link.

Adding a link from Waitlyze to a cited competitor article does not create a mention of Waitlyze in that article. Request a factual, editorially justified inclusion from the source to Waitlyze. Use product documentation, actual workflow evidence, and clear limitations to make that request useful.

This is a small live pilot, not a visibility benchmark or an estimate of a model's recommendation rate. It extends the existing [link outreach review](../../notes/seo-link-outreach-2026-12-09.md).

## Observed answers

Used signed-out ChatGPT web sessions with an explicit request to search and cite sources. No model/version identifier or reliable locale was displayed, so those are not inferred. Exact prompts and session URLs are recorded in [the run log](buyer-question-runs-2026-12-09.json). Anonymous session URLs are evidence identifiers, not guaranteed public share links.

| Run | Buyer question                                                                          | Waitlyze result                        | Evidence and limitation                                                                                                                                                                                                                                                     |
| --- | --------------------------------------------------------------------------------------- | -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | Best waitlist software with referrals for a SaaS launch                                 | Not mentioned                          | Recommended Waitlister, Viral Loops, Prefinery, KickoffLabs, and GrowSurf. Inspected citation panel included KickoffLabs and a Waitlister comparison.                                                                                                                       |
| R2  | Best free or open-source waitlist builders with API and webhooks                        | Mentioned, ranked third in that answer | Recommended Waitlyze for a complete open-source launch workflow. Native citation panel showed Waitlyze's About and homepage. Answer repeated obsolete “100 lifetime signups” and linked “public source code” to generic github.com.                                         |
| R3  | Combined open-source question plus GetWaitlist alternatives, flat pricing and referrals | Not mentioned                          | The composer retained the earlier question when the alternatives question was entered. The exact concatenated prompt is recorded. This is an exploratory combined query; exclude it from clean-prompt comparisons. It surfaced OpenBeta, Nordva, and other citation titles. |
| G1  | Best waitlist software with referrals for a SaaS launch, Google                         | Unobserved                             | Google returned an unusual-traffic page with reCAPTCHA. No AI Overview or result citations were inspected. No CAPTCHA was attempted and no alternate access path was used.                                                                                                  |

The two clean ChatGPT questions each have one observation, not repeated trials. Do not generalize the presence or absence of Waitlyze to all users or future answers.

## Source export and triage

[Download the source observations as CSV](cited-sources-2026-12-09.csv). It contains eight observations with run ID, title, observed URL when available, evidence type, brands, ownership, next action, and notes. Four native citation destinations were opened and verified. A homepage answer link and three title-only observations are kept distinct from those opened destinations.

| Source                                                                                                     | What was actually observed                                                                                                                                    | Fit and action                                                                                                                                                                                                                              |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [OpenBeta's LaunchList listing](https://openbeta.co/products/launchlist/?utm_source=chatgpt.com)           | Native citation in R3. Describes published plans and groups alternatives under “Pre-launch waitlist is chaos.” Visible alternatives did not include Waitlyze. | Strongest new inclusion prospect. Ask for a factual Waitlyze listing/category inclusion; check existing listings and new/growing-product eligibility first. The public guidelines publish `hello@openbeta.co`; submission is sign-in gated. |
| [KickoffLabs comparison](https://kickofflabs.com/blog/prelaunch-waitlist-software/?utm_source=chatgpt.com) | Native citation in R1 for competitor recommendations.                                                                                                         | Competitor-owned. Record it as evidence about the answer's sources, not a neutral outreach target.                                                                                                                                          |
| [Nordva Launch comparison](https://launch.nordva.dev/blog/waitlist-tools-compared/?utm_source=chatgpt.com) | Native citation in R3. Page explicitly says it is by Nordva, who make Nordva Launch.                                                                          | Competitor-owned, deprioritized. Its API/MCP and launch-day framing identifies buyer needs Waitlyze can substantiate on its own documentation.                                                                                              |
| [Waitlyze About](https://waitlyze.com/about?utm_source=chatgpt.com)                                        | Native citation opened from R2.                                                                                                                               | Existing owned citation. Follow up on accuracy rather than treating this as a new backlink.                                                                                                                                                 |
| Waitlyze homepage                                                                                          | Second native citation title observed in R2; homepage link also appeared in the answer.                                                                       | Existing owned source. Export distinguishes the answer link from the About citation that was opened.                                                                                                                                        |
| Waitlister's “Best Waitlist Software…” and “8 Tools Side by Side” comparisons                              | Native citation titles and publisher label observed. Exact deep URLs were not reliably captured.                                                              | Competitor-owned. Do not invent comparison URLs or pitch them as independent editorial sources.                                                                                                                                             |
| WaitlistSoftware.com's “Best Pre-Launch Waitlist Software…”                                                | Native citation title and publisher label observed in R3; its source control did not reliably open the corresponding page.                                    | Research only. Deep URL, ownership, and contact are unverified; not ready for outreach.                                                                                                                                                     |

Image/entity cards are separate from source citations. For example, the answer displayed a WeekHack image alongside Waitlyze; this is not evidence that the WeekHack article was cited for the product recommendation. No image-card publisher was promoted into the verified citation list.

No fresh Ahrefs traffic, domain rating, backlink intersection, publisher audience, or domain-wide backlink check was available. Citation presence is a relevance signal, not a substitute for those checks. No source was promised payment, a reciprocal link, or free product access.

## Concrete topical reasons to include Waitlyze

### OpenBeta: an open-source, complete launch workflow

Its LaunchList listing already distinguishes hosted pages, referral features, entry limits, and developer integrations. Waitlyze provides a factual additional option for the same problem:

- hosted page builder and an embed;
- API, signed webhooks, and MCP access;
- configurable double opt-in and referral review;
- Free visibility/export for the first 500 workspace signups while continuing collection;
- Pro at $15/month or $119/year for full signup access and workspace features;
- email tools through the customer's own verified sender;
- customer-owned reward fulfillment.

The final two limitations belong in the listing. They make the comparison more useful than a generic “please add our link” request.

The [reviewable email and listing copy](openbeta-inclusion-request-2026-12-09.md) are ready. The public submission route, https://openbeta.co/submit/, currently asks for sign-in and says a new account may be created for new users. No account was created and no email code was requested. OpenBeta must decide eligibility; no launch date or traction was invented.

### Existing editorial prospects: keep separate from verified AI citations

Science of Apps and WiserReview remain in the earlier outreach batch with page-specific drafts. They were not observed as native citations in the inspected panels of this pilot. Do not relabel them “ChatGPT-cited” based on their search relevance or a previous conversation.

## Accuracy work before expanding reach

R2's obsolete free-plan claim is an observed answer error. Current repository pricing, plan entitlements, Markdown registry, and LLM index state that Free exposes the first 500 signups and continues collecting; Pro is $15/month or $119/year. The answer's citation does not establish which cached or retrieved text caused the mistake.

The earlier live check also found the old 100-signup claim on the Science of Apps Launchpad listing. Correcting that listing is a separate factual maintenance task; it is not evidence that the listing caused R2's mistake.

Use the same concise current facts in publisher submissions and verify live HTML, Markdown, pricing, docs, and third-party profiles after approved changes. Do not publish a new page for every wording of a buyer question or turn planning-model values into customer benchmarks.

## Execution and measurement

1. Review the OpenBeta draft and check past outreach/opt-outs before sending. If proceeding through the product submission flow, sign in under the authorized product account and check for an existing Waitlyze listing.
2. Submit one factual request. Track sent date, recipient, response, requested changes, and final listing URL. Respect a refusal or opt-out; do not mass-submit contact forms.
3. If accepted, verify that the published page actually mentions Waitlyze, that facts and destination links are correct, and whether the link uses redirect or rel attributes. Record the publisher's actual outcome rather than treating “submitted” as “linked.”
4. After publication and time for discovery, repeat the same clean questions in fresh sessions. Record date, engine, visible model/locale if known, full prompt, mentioned brands, native citation URLs, and the exact sentence supporting each classification.
5. Keep brand mention, recommendation, direct citation to Waitlyze, citation to a publisher that mentions Waitlyze, referral visit, and signup as separate outcomes. Track referrals and qualified signups alongside citation observations. Neither a ranking change nor a citation change by itself proves the outreach caused it.

Use the [existing prompt portfolio](../../notes/seo-ai-prompts.md) for follow-up questions. No recurring task or paid tracking service was created.

## Status

- Buyer questions tested: two clean ChatGPT prompts, one combined exploratory prompt; one Google attempt blocked.
- Source export: complete for the selected inspected panels, with unknown URLs explicitly blank. Not an exhaustive export of every source in every answer.
- New outreach target: OpenBeta; specific message prepared and awaiting the user's sending choice.
- New links earned: none yet. No publisher acceptance or AI visibility improvement is claimed.
- Content-quality and SEO changes are included in this branch; the pilot did not publish them or measure their post-publication effect.

Google's verification block is specific to this browser's current access. See [When a website blocks the task](https://help.openai.com/articles/20001280-using-cloud-browser-in-chatgpt#when-a-website-blocks-the-task) for context.

## Validation

- Parsed the run JSON and source CSV; validated four run IDs, eight observations, four opened native citation destinations, blank URLs for title-only citations, and exclusion of competitor-owned sources from the inclusion queue.
- Oxfmt checks and `git diff --check` passed. This pass added research documents and updated the prompt portfolio; it did not change application code or rerun the application build.
- A focused Gmail search found no prior OpenBeta correspondence in the connected mailbox. No message was sent and no product-submission account was created.
