# Forms and MCP implementation audit — 19 December 2026

Baseline: merged PR #371 (`1591bf35`). All 114 open issue bodies and available comments were read. An open issue is not proof of missing implementation. Closure requires verification against its complete acceptance criteria.

## Issue inventory

| Issue                                                   | Request                                                                                                                       | Disposition                                               |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| [#367](https://github.com/FALAK097/waitlyze/issues/367) | Error: Outbox deliveries exhausted retries                                                                                    | Outside this implementation: retain open                  |
| [#206](https://github.com/FALAK097/waitlyze/issues/206) | epic(forms): Waitlyze Forms — interactive intake, survey & application engine to replace Google Forms and Typeform            | Related: reconcile implementation and acceptance criteria |
| [#213](https://github.com/FALAK097/waitlyze/issues/213) | feat(forms): secure file and document uploads via Cloudflare R2                                                               | Related: reconcile implementation and acceptance criteria |
| [#208](https://github.com/FALAK097/waitlyze/issues/208) | feat(forms): include dynamic custom field answers in audience CSV export                                                      | Related: reconcile implementation and acceptance criteria |
| [#218](https://github.com/FALAK097/waitlyze/issues/218) | feat(forms): interactive embed formats — popup modal, sliding drawer, and floating widget                                     | Related: reconcile implementation and acceptance criteria |
| [#347](https://github.com/FALAK097/waitlyze/issues/347) | feat(forms): import portable form definitions into a reviewable draft                                                         | Related: reconcile implementation and acceptance criteria |
| [#348](https://github.com/FALAK097/waitlyze/issues/348) | feat(insights): explain drop-off by step and make response limits predictable                                                 | Related: reconcile implementation and acceptance criteria |
| [#349](https://github.com/FALAK097/waitlyze/issues/349) | feat(responses): assign applications and record approval decisions in the inbox                                               | Related: reconcile implementation and acceptance criteria |
| [#344](https://github.com/FALAK097/waitlyze/issues/344) | feat(fields): add address, date range and plain-language validation presets                                                   | Related: reconcile implementation and acceptance criteria |
| [#346](https://github.com/FALAK097/waitlyze/issues/346) | feat(forms): add booking handoffs and capacity limits per option                                                              | Related: reconcile implementation and acceptance criteria |
| [#345](https://github.com/FALAK097/waitlyze/issues/345) | feat(forms): support repeatable groups and managed choice lists                                                               | Related: reconcile implementation and acceptance criteria |
| [#341](https://github.com/FALAK097/waitlyze/issues/341) | feat(responses): filter by answers and save reusable inbox views                                                              | Related: reconcile implementation and acceptance criteria |
| [#343](https://github.com/FALAK097/waitlyze/issues/343) | feat(responses): allow time-limited respondent corrections with revision history                                              | Related: reconcile implementation and acceptance criteria |
| [#342](https://github.com/FALAK097/waitlyze/issues/342) | feat(forms): resume a draft securely across devices and opt in to reminders                                                   | Related: reconcile implementation and acceptance criteria |
| [#336](https://github.com/FALAK097/waitlyze/issues/336) | plan(forms): prioritize the creator and respondent journey from competitive research                                          | Related: reconcile implementation and acceptance criteria |
| [#340](https://github.com/FALAK097/waitlyze/issues/340) | feat(integrations): guide creators from a form to a verified destination without JSON                                         | Related: reconcile implementation and acceptance criteria |
| [#339](https://github.com/FALAK097/waitlyze/issues/339) | feat(forms): explain branching rules and trace the path in Try form                                                           | Related: reconcile implementation and acceptance criteria |
| [#338](https://github.com/FALAK097/waitlyze/issues/338) | feat(builder): edit questions directly on the canvas with an accessible question outline                                      | Related: reconcile implementation and acceptance criteria |
| [#337](https://github.com/FALAK097/waitlyze/issues/337) | feat(workspace): widen the builder and data views and collapse panels on tablets                                              | Related: reconcile implementation and acceptance criteria |
| [#334](https://github.com/FALAK097/waitlyze/issues/334) | ZodError: [ { "code": "invalid_union", "errors": [ [ { "code": "invalid_value",                                               | Outside this implementation: retain open                  |
| [#332](https://github.com/FALAK097/waitlyze/issues/332) | Error: Invalid Server Actions request.                                                                                        | Outside this implementation: retain open                  |
| [#330](https://github.com/FALAK097/waitlyze/issues/330) | TypeError: No initial boundary string (or you have a truncated message).                                                      | Outside this implementation: retain open                  |
| [#331](https://github.com/FALAK097/waitlyze/issues/331) | TypeError: Invalid URL string.                                                                                                | Outside this implementation: retain open                  |
| [#326](https://github.com/FALAK097/waitlyze/issues/326) | Error: Rate limiting is temporarily unavailable.                                                                              | Outside this implementation: retain open                  |
| [#323](https://github.com/FALAK097/waitlyze/issues/323) | PrismaClientKnownRequestError: PrismaClientKnownRequestError: P2022                                                           | Outside this implementation: retain open                  |
| [#321](https://github.com/FALAK097/waitlyze/issues/321) | Error: Worker returned HTTP 502                                                                                               | Outside this implementation: retain open                  |
| [#320](https://github.com/FALAK097/waitlyze/issues/320) | PrismaClientKnownRequestError: PrismaClientKnownRequestError: P2022                                                           | Outside this implementation: retain open                  |
| [#316](https://github.com/FALAK097/waitlyze/issues/316) | Error: Outbox deliveries exhausted retries                                                                                    | Outside this implementation: retain open                  |
| [#159](https://github.com/FALAK097/waitlyze/issues/159) | content: Referral fraud prevention checklist for waitlist campaigns                                                           | Outside this implementation: retain open                  |
| [#276](https://github.com/FALAK097/waitlyze/issues/276) | feat(seo): Wave 5.2 — ship platform integration landing pages (Framer, Webflow, Next.js, Carrd, WordPress)                    | Outside this implementation: retain open                  |
| [#301](https://github.com/FALAK097/waitlyze/issues/301) | epic(growth): Competitive Parity & SEO Acceleration Roadmap (Nov 2026 Audit)                                                  | Outside this implementation: retain open                  |
| [#300](https://github.com/FALAK097/waitlyze/issues/300) | chore(launch): execute ChatGPT Plugin submission, Brave Search indexation, Science of Apps Launchpad, and Guideflow outreach  | Outside this implementation: retain open                  |
| [#299](https://github.com/FALAK097/waitlyze/issues/299) | feat(ai,forms): in-app AI page generator, agent prompt-to-draft API/MCP, and multi-identifier signups (phone/username/wallet) | Related: reconcile implementation and acceptance criteria |
| [#298](https://github.com/FALAK097/waitlyze/issues/298) | feat(integrations): official WordPress.org plugin (Gutenberg block, shortcode, and form forwarding)                           | Outside this implementation: retain open                  |
| [#297](https://github.com/FALAK097/waitlyze/issues/297) | feat(integrations): conversion pixels (GA4, Meta Pixel) and native ESP sync (Klaviyo, Mailchimp, Kit)                         | Related: reconcile implementation and acceptance criteria |
| [#296](https://github.com/FALAK097/waitlyze/issues/296) | feat(email): subscriber tags, saved segments, open/click analytics, and flexible send targeting                               | Outside this implementation: retain open                  |
| [#295](https://github.com/FALAK097/waitlyze/issues/295) | feat(growth): opt-in /explore public waitlist showcase directory for Waitlyze launches                                        | Outside this implementation: retain open                  |
| [#294](https://github.com/FALAK097/waitlyze/issues/294) | feat(seo): add vertical use-case pages, waitlist glossary, and enterprise trust pages (/dpa, /security, /subprocessors)       | Outside this implementation: retain open                  |
| [#293](https://github.com/FALAK097/waitlyze/issues/293) | feat(seo): add non-waitlist migration and alternative pages (Tally, Google Forms, Carrd, Mailchimp)                           | Outside this implementation: retain open                  |
| [#292](https://github.com/FALAK097/waitlyze/issues/292) | feat(seo): ship 8 dedicated single-feature landing pages (/features/[slug])                                                   | Outside this implementation: retain open                  |
| [#291](https://github.com/FALAK097/waitlyze/issues/291) | feat(marketing): interactive /demo sandbox showcasing live signup, referral jump, embed, and API                              | Outside this implementation: retain open                  |
| [#290](https://github.com/FALAK097/waitlyze/issues/290) | feat(email): zero-setup default shared sender for Pro automations and starter broadcasts                                      | Outside this implementation: retain open                  |
| [#255](https://github.com/FALAK097/waitlyze/issues/255) | epic(launch): Waitlyze Master GTM Launch, Directory Backlink & SEO Playbook                                                   | Outside this implementation: retain open                  |
| [#275](https://github.com/FALAK097/waitlyze/issues/275) | feat(seo): Wave 5.1 — build interactive launch checklists & curated launch directory hub on waitlyze.com                      | Outside this implementation: retain open                  |
| [#274](https://github.com/FALAK097/waitlyze/issues/274) | chore(launch): Wave 4.3 — Hacker News (Show HN) & Reddit technical launch wave                                                | Outside this implementation: retain open                  |
| [#273](https://github.com/FALAK097/waitlyze/issues/273) | chore(launch): Wave 4.2 (PH Launch Day) — Product Hunt hour-by-hour launch execution                                          | Outside this implementation: retain open                  |
| [#272](https://github.com/FALAK097/waitlyze/issues/272) | chore(launch): Wave 4.1 (14 Days Pre-PH) — Product Hunt profile warmup & asset kit preparation                                | Outside this implementation: retain open                  |
| [#271](https://github.com/FALAK097/waitlyze/issues/271) | chore(launch): Wave 3.5 (Mon W4) — launch on Fazier (DR 85), Startup Fame (DR 84), Turbo0 (DR 81) & BetaList (DR 77)          | Outside this implementation: retain open                  |
| [#270](https://github.com/FALAK097/waitlyze/issues/270) | chore(launch): Wave 3.4 (Fri W3) — launch on PeerPush (peerpush.net · DR 79 · Free Dofollow)                                  | Outside this implementation: retain open                  |
| [#269](https://github.com/FALAK097/waitlyze/issues/269) | chore(launch): Wave 3.3 (Thu W3) — launch on Uneed (uneed.best · DR 76 · Free Dofollow)                                       | Outside this implementation: retain open                  |
| [#268](https://github.com/FALAK097/waitlyze/issues/268) | chore(launch): Wave 3.2 (Wed W3) — launch on Peerlist Launchpad (peerlist.io · DR 78 · Free Dofollow)                         | Outside this implementation: retain open                  |
| [#267](https://github.com/FALAK097/waitlyze/issues/267) | chore(launch): Wave 3.1 (Tue W3) — launch on Dev Hunt (devhunt.org · DR 76+ · Free Dofollow)                                  | Outside this implementation: retain open                  |
| [#266](https://github.com/FALAK097/waitlyze/issues/266) | chore(launch): Wave 2.6 — submit Waitlyze to TinyShelf curated directory (https://www.tinyshelf.co/)                          | Outside this implementation: retain open                  |
| [#265](https://github.com/FALAK097/waitlyze/issues/265) | chore(launch): Wave 2.5 — submit to verified free dofollow directories (Zumvu, Findly.tools, ToolPilot, Dang.ai · DR 79–83)   | Outside this implementation: retain open                  |
| [#264](https://github.com/FALAK097/waitlyze/issues/264) | chore(launch): Wave 2.4 — list Waitlyze on AlternativeTo & SaaSHub (DR 77–86 · Comparison Traffic)                            | Outside this implementation: retain open                  |
| [#263](https://github.com/FALAK097/waitlyze/issues/263) | chore(launch): Wave 2.3 — claim G2 vendor profile & collect first 5 verified reviews (DR 91 · Free Dofollow)                  | Outside this implementation: retain open                  |
| [#262](https://github.com/FALAK097/waitlyze/issues/262) | chore(launch): Wave 2.2 — claim Gartner Digital Markets profile on Capterra & GetApp (DR 92 · Free Dofollow)                  | Outside this implementation: retain open                  |
| [#261](https://github.com/FALAK097/waitlyze/issues/261) | chore(launch): Wave 2.1 — create SourceForge vendor listing (DR 93 · Free Dofollow)                                           | Outside this implementation: retain open                  |
| [#260](https://github.com/FALAK097/waitlyze/issues/260) | chore(launch): Wave 1.5 — optimize GitHub repository homepage, README & topics (FALAK097/waitlyze · DR 97)                    | Outside this implementation: retain open                  |
| [#259](https://github.com/FALAK097/waitlyze/issues/259) | chore(launch): Wave 1.4 — submit Waitlyze MCP to Smithery.ai, Glama.ai, PulseMCP & Cursor Directory (DR 75–79)                | Outside this implementation: retain open                  |
| [#258](https://github.com/FALAK097/waitlyze/issues/258) | chore(launch): Wave 1.3 — submit Waitlyze to Claude Plugin & MCP Directory (DR 90+ · Free Dofollow)                           | Outside this implementation: retain open                  |
| [#257](https://github.com/FALAK097/waitlyze/issues/257) | chore(launch): Wave 1.2 — register Waitlyze on Official MCP Registry (DR 91 · Free Dofollow)                                  | Outside this implementation: retain open                  |
| [#256](https://github.com/FALAK097/waitlyze/issues/256) | chore(launch): Wave 1.1 — submit Waitlyze MCP to Docker MCP Catalog (DR 92 · Free Dofollow)                                   | Outside this implementation: retain open                  |
| [#254](https://github.com/FALAK097/waitlyze/issues/254) | SEO: establish Waitlyze brand entity and earn organized branded sitelinks                                                     | Outside this implementation: retain open                  |
| [#220](https://github.com/FALAK097/waitlyze/issues/220) | feat(forms): instant founder notifications via Slack, Discord, and email on new submission                                    | Related: reconcile implementation and acceptance criteria |
| [#219](https://github.com/FALAK097/waitlyze/issues/219) | feat(forms): paid form submissions and deposit collection via Dodo Payments                                                   | Deferred: merchant setup                                  |
| [#217](https://github.com/FALAK097/waitlyze/issues/217) | feat(forms): direct Google Sheets and Notion database sync integrations                                                       | Related: reconcile implementation and acceptance criteria |
| [#216](https://github.com/FALAK097/waitlyze/issues/216) | feat(forms): respondent email confirmation receipt and custom branching ending screens                                        | Related: reconcile implementation and acceptance criteria |
| [#212](https://github.com/FALAK097/waitlyze/issues/212) | feat(forms): aggregated survey analytics and question response distribution charts                                            | Related: reconcile implementation and acceptance criteria |
| [#211](https://github.com/FALAK097/waitlyze/issues/211) | feat(forms): answer-based lead qualification, VIP scoring, and conditional branch logic                                       | Related: reconcile implementation and acceptance criteria |
| [#207](https://github.com/FALAK097/waitlyze/issues/207) | feat(forms): surface custom question answers in audience table and subscriber profile sheet                                   | Related: reconcile implementation and acceptance criteria |
| [#203](https://github.com/FALAK097/waitlyze/issues/203) | feat(i18n): per-campaign string and label localization for waitlist forms, cockpit, and emails                                | Related: reconcile implementation and acceptance criteria |
| [#202](https://github.com/FALAK097/waitlyze/issues/202) | feat(campaigns): giveaway and viral contest mode with entry-weighted winner picker                                            | Outside this implementation: retain open                  |
| [#200](https://github.com/FALAK097/waitlyze/issues/200) | feat(compliance): subscriber self-serve GDPR data export, right-to-be-forgotten erasure, and retention rules                  | Related: reconcile implementation and acceptance criteria |
| [#199](https://github.com/FALAK097/waitlyze/issues/199) | feat(trust): subscriber trust scoring, sybil detection, and abuse review dashboard                                            | Outside this implementation: retain open                  |
| [#198](https://github.com/FALAK097/waitlyze/issues/198) | feat(ai): Model Context Protocol (MCP) server for Waitlyze API                                                                | Related: reconcile implementation and acceptance criteria |
| [#197](https://github.com/FALAK097/waitlyze/issues/197) | feat(campaigns): in-app updates feed and mini-changelog with RSS for waitlists                                                | Outside this implementation: retain open                  |
| [#196](https://github.com/FALAK097/waitlyze/issues/196) | feat(email): visual automation branching, conditional delays, and A/B split-testing                                           | Outside this implementation: retain open                  |
| [#195](https://github.com/FALAK097/waitlyze/issues/195) | feat(analytics): downstream conversion tracking and referral revenue attribution                                              | Outside this implementation: retain open                  |
| [#194](https://github.com/FALAK097/waitlyze/issues/194) | feat(builder): landing page A/B variant testing with conversion scoring                                                       | Outside this implementation: retain open                  |
| [#193](https://github.com/FALAK097/waitlyze/issues/193) | feat(launch): funnel pipeline stages and early-access batch invite management                                                 | Outside this implementation: retain open                  |
| [#192](https://github.com/FALAK097/waitlyze/issues/192) | feat(dashboard): cross-waitlist overview dashboard with aggregated analytics and filters                                      | Outside this implementation: retain open                  |
| [#191](https://github.com/FALAK097/waitlyze/issues/191) | feat(forms): multi-step forms, conditional logic, and advanced field types                                                    | Related: reconcile implementation and acceptance criteria |
| [#190](https://github.com/FALAK097/waitlyze/issues/190) | feat(forms): popup capture modal and embed script to wrap existing site forms                                                 | Related: reconcile implementation and acceptance criteria |
| [#187](https://github.com/FALAK097/waitlyze/issues/187) | content: Framer website examples and what to copy                                                                             | Outside this implementation: retain open                  |
| [#186](https://github.com/FALAK097/waitlyze/issues/186) | content: Best AI landing page builders and where signups go                                                                   | Outside this implementation: retain open                  |
| [#184](https://github.com/FALAK097/waitlyze/issues/184) | content: Newsletter referral program guide                                                                                    | Outside this implementation: retain open                  |
| [#183](https://github.com/FALAK097/waitlyze/issues/183) | content: Dropbox referral program breakdown                                                                                   | Outside this implementation: retain open                  |
| [#182](https://github.com/FALAK097/waitlyze/issues/182) | content: Morning Brew referral program breakdown                                                                              | Outside this implementation: retain open                  |
| [#181](https://github.com/FALAK097/waitlyze/issues/181) | content: Airbnb referral program breakdown                                                                                    | Outside this implementation: retain open                  |
| [#180](https://github.com/FALAK097/waitlyze/issues/180) | content: Waitlisted: what it means and what to do next                                                                        | Outside this implementation: retain open                  |
| [#179](https://github.com/FALAK097/waitlyze/issues/179) | content: How to engage and retain waitlist subscribers before launch                                                          | Outside this implementation: retain open                  |
| [#178](https://github.com/FALAK097/waitlyze/issues/178) | content: Key email metrics to track for a waitlist                                                                            | Outside this implementation: retain open                  |
| [#177](https://github.com/FALAK097/waitlyze/issues/177) | content: Top email marketing mistakes to avoid                                                                                | Outside this implementation: retain open                  |
| [#176](https://github.com/FALAK097/waitlyze/issues/176) | content: MVP examples and what each one tested                                                                                | Outside this implementation: retain open                  |
| [#175](https://github.com/FALAK097/waitlyze/issues/175) | content: Waitlist and product launch statistics (backed by data)                                                              | Outside this implementation: retain open                  |
| [#174](https://github.com/FALAK097/waitlyze/issues/174) | content: Coming soon page examples and what to copy                                                                           | Outside this implementation: retain open                  |
| [#173](https://github.com/FALAK097/waitlyze/issues/173) | content: Product launch strategy: waitlist first, ship second                                                                 | Outside this implementation: retain open                  |
| [#172](https://github.com/FALAK097/waitlyze/issues/172) | content: Startup marketing strategy: pre-launch tactics that work                                                             | Outside this implementation: retain open                  |
| [#171](https://github.com/FALAK097/waitlyze/issues/171) | content: Referral marketing examples: 7 programs and what worked                                                              | Outside this implementation: retain open                  |
| [#170](https://github.com/FALAK097/waitlyze/issues/170) | content: B2B referral program: how to build one                                                                               | Outside this implementation: retain open                  |
| [#169](https://github.com/FALAK097/waitlyze/issues/169) | content: Best post-launch campaign ideas to extend momentum                                                                   | Outside this implementation: retain open                  |
| [#168](https://github.com/FALAK097/waitlyze/issues/168) | content: What is referral marketing and how it applies to waitlists                                                           | Outside this implementation: retain open                  |
| [#167](https://github.com/FALAK097/waitlyze/issues/167) | content: Early adopters list before launch: outreach playbook                                                                 | Outside this implementation: retain open                  |
| [#166](https://github.com/FALAK097/waitlyze/issues/166) | content: Go-to-market strategy: why a referral waitlist should come first                                                     | Outside this implementation: retain open                  |
| [#164](https://github.com/FALAK097/waitlyze/issues/164) | content: Waitlist teardown series using original hypothetical examples                                                        | Outside this implementation: retain open                  |
| [#163](https://github.com/FALAK097/waitlyze/issues/163) | content: Waitlist strategy guides by launch type                                                                              | Outside this implementation: retain open                  |
| [#162](https://github.com/FALAK097/waitlyze/issues/162) | content: Launch email templates for each waitlist segment                                                                     | Outside this implementation: retain open                  |
| [#160](https://github.com/FALAK097/waitlyze/issues/160) | content: Waitlist vs preorder vs private beta decision guide                                                                  | Outside this implementation: retain open                  |
| [#145](https://github.com/FALAK097/waitlyze/issues/145) | [EPIC] Email Studio Production Hardening & Integrations Roadmap                                                               | Outside this implementation: retain open                  |
| [#144](https://github.com/FALAK097/waitlyze/issues/144) | feat(integrations): B2B & launch ops sync (Notion, Airtable, and Google Sheets)                                               | Related: reconcile implementation and acceptance criteria |
| [#143](https://github.com/FALAK097/waitlyze/issues/143) | feat(rewards): automated reward tier fulfillment (Discord role/invite claim & Stripe/Shopify promo codes)                     | Outside this implementation: retain open                  |
| [#142](https://github.com/FALAK097/waitlyze/issues/142) | feat(analytics): client & server conversion pixels (PostHog, GA4, Meta Pixel, X Pixel)                                        | Related: reconcile implementation and acceptance criteria |
| [#141](https://github.com/FALAK097/waitlyze/issues/141) | feat(integrations): native ESP & CRM subscriber sync (Resend Contacts, Loops.so, Kit, HubSpot, Attio)                         | Outside this implementation: retain open                  |

## Delivery checklist

- [ ] Verify existing acceptance criteria and close only fully covered issues.
- [ ] MCP schemas/template discovery, targeted edits, revision conflicts, dry-run/preview, cloning/import, asset handling and pagination.
- [ ] Full eligible-response aggregation and precise analytics populations.
- [ ] Custom email, choice constraints/search, date constraints and defaults.
- [ ] Nested logic, requiredness, page routing and calculations.
- [ ] Matrix, signature, content/layout and language support.
- [ ] PDF automation, verification, retention and organization/history.
- [ ] Embedded AI/brand workflows and integration parity.
- [ ] Desktop/mobile runtime checks, lint/format, CI and PR screenshots.

Payments remain deferred. No issue is closed merely because an implementation file exists. Unrelated content, outreach and product experiments remain outside this PR.

## Verification checkpoint — 21 December 2026

- Recreated an isolated SQLite database from all 13 migrations under Node 24.
- Live authenticated MCP: scoped project search, denial of another workspace's project, authoring-schema discovery, dry-run isolation, targeted save and current-revision conflict recovery passed.
- Live answer insights included all 2,601 synthetic eligible responses with the expected rating average.
- Lint, formatting and diff checks passed. Local production build remains skipped at the user's request.
- The broader checklist above remains open. No issue has been closed based solely on this batch.

### Matrix checkpoint

- Required single-choice and multi-choice rows validate server-side; unexpected rows/options are rejected.
- Corrections preserve structured row IDs; CSV contains readable row/choice summaries.
- Live MCP insights return a separate distribution for each row, with independent counts.
- Browser interaction at 1280px and 390px preserves selections. The table scrolls inside its container; the 390px page has no horizontal overflow.
- Signature, content/layout, localization and other checklist items remain open.

### Defaults and CSV checkpoint

- Typed question defaults preserve saved/URL answers, explicit empty values, zero and false; default consent is rejected.
- Choice edits retain or remove defaults consistently, and changing question type clears incompatible defaults.
- #208 remains open: the dashboard supported custom CSV columns, but REST v1 did not. The new PR now appends question/calculated-value columns using the shared serializer.
- Authenticated REST checks cover published headings, stable IDs across changed labels, missing legacy answers, matrix summaries, and formula-prefix protection including leading whitespace.

### Signature checkpoint

- Added drawn and typed signatures with full-name entry, bounded coordinate storage and protected response display.
- Server checks reject malformed methods, nonfinite/out-of-range coordinates, excessive strokes/points and empty drawn signatures. Signed answers remain excluded from respondent correction fields.
- CSV includes signer names; individual print/PDF output includes validated drawn signatures and waits for images to decode.
- Browser checks verified typed entry, mode switching, preserved names and drawing-area dimensions at 1280px and 390px, with no page overflow. Automated drag simulation timed out, so full pointer-drawing verification remains open.

### Analytics resource-use review

- Replaced the retained response array with a counter accumulator and 16-row batches. Each batch is discarded after aggregation; answers are visited once and routed to indexed question counters.
- A 100,000-response accumulator exercise checked choices/Other, CSAT, NPS, ranking and matrix counts. Retained heap growth after collection was approximately 49 KB. This measures the accumulator, not a complete 100,000-row Cloudflare request.
- Live authenticated MCP still reports all 2,601 completed synthetic responses. Empty fields, duplicate IDs, invalid numbers and legacy decimal ratings were also checked.
- Tag-key retention is bounded to 5,000 distinct values with explicit `tagsTruncated` metadata when exceeded.

### Review regression checkpoint

- Live label-only MCP edits preserve all unrelated question properties; patch schemas remove nested defaults while retaining validation bounds.
- Live draft saves accept incomplete signature and matrix answers together; final submission still enforces complete required answers.
- Conditional optional groups accept an empty row array. Formula checks reject incompatible result/input types, and braced references support all allowed IDs.
- Deleted question IDs/labels are recovered from the exported response page.
- Browser checks in conversational mode confirmed visible, linked error messages for both signature and matrix questions. The existing shared error wrapper already provides the alert and `aria-describedby` target; no duplicate error renderer was added.

### D1 query-budget correction

- Supersedes the earlier 16-row unbounded scan: batches now contain up to 64 rows, and answer/tag analysis is capped at 50,000 recent saved responses (at most 782 page queries).
- Overall response/funnel counts come from one grouped database count and remain exact. Above the cap, Results displays a sampling notice and API/MCP returns `answerSample`, including its scope.
- Live authenticated checks passed at 20,000 responses without sampling and at 50,010 responses with 50,000 analyzed rows, exact overall totals, correct ratings and explicit sampling metadata. These are local SQLite runtime checks, not a production D1 load test.

### CodeRabbit correctness and privacy checkpoint

- MCP analytics drops `$mcp_parameters`, legacy `$mcp_args`, and `$mcp_response`. An inline check against the actual hook confirms synthetic private import/edit text is absent.
- Patch objects merge recursively without applying omitted defaults. Replacement arrays keep complete element schemas and their accepted defaults. Targeted updates accept `unset: ["defaultValue"]` to clear optional top-level properties; final snapshot validation protects required members.
- Matrix rows use owned arrays, including IDs `constructor`, `key`, and `url`; these rows rendered, accepted selections, and completed a live synthetic response with all structured answers retained. Matrix controls no longer offer unsupported Other choices, and conversion resets incompatible option keys.
- Blocked dates retain a local text draft and validate on blur. Grouped-rule targets follow actual condition sources. Calculated values are accessible in form settings.
- Calculation checks cover first-occurrence duplicate answers, matching checkbox/multiselect coercion, constant division by zero, retained values in returning confirmations, and numeric default ranges.
- CSV columns use stable `Question [id]` headers and published metadata or authorized response data. Draft labels are not read. Clients can provide the same comma-separated `questionIds` on every page to fix column order, including fields deleted from the current form; schema discovery without that parameter remains page-local for historical fields.
- Clone/import requests persist a creation-request hash (migration 0014). An exact retry recovers the original destination before checking an advanced source revision. Changed source content/revision with the same key is rejected, and unreadable clone sources fail rather than substituting a starter. Recovered destinations may have later edits; callers must read the current project before publication.
- Live checks cover clone and import creation/retry/mismatch handling, CSV ID columns, and nested edits with optional-property removal. `pnpm check` passes; a local production build remains intentionally skipped.

### Deployment compatibility and rollback

New matrix/signature types and calculation/group configuration require this runtime's readers. Older application versions cannot safely serve every publication created by this PR. An application rollback does not roll back published data.

Keep this PR in draft until deployment verification is complete. Apply migration 0014 before enabling the new authoring tools. Deploy the matching reader/publisher together, then verify a published form and draft recovery. Before routing traffic to any older runtime, validate each active publication using that target version's schema. If any fails, keep compatible readers deployed; an authorized publisher must deliberately restore and verify compatible content first. Do not silently strip questions or calculations. Restoring content creates a new publication revision, so verify respondent draft recovery separately and preserve earlier answers for manual recovery when revisions differ. No downgrade or automatic publication migration was performed in this task.

### Drawn signature runtime verification — 22 December 2026

- Real pointer testing found shared product icon CSS disabled pointer events on the signature SVG. The drawing surface now explicitly enables pointer events.
- Playwright mouse gestures passed at 1280px and 390px: 25 points rendered, required signature validation passed, and the full form completed. Database readback confirmed the drawn method, signer name, stroke points and bounded normalized coordinates for both responses.
- Desktop/mobile screenshots were captured outside the feature diff. The mobile screenshot was inspected. This supersedes the earlier unverified pointer-drawing checkpoint; touch-device hardware testing remains separate.
- `pnpm check` and diff checks passed. Production build remains delegated to PR CI.

### Settings, confirmation and logic-preview checkpoint

- Targeted MCP edits now include general form settings and the main confirmation screen, using typed schemas and the existing revision/dry-run/final-validation path. Other questions and settings are preserved.
- Added a read-only logic preview for sample answers, including defaults, visible/required questions, matched rules, calculated values, score, tags, ending and custom-answer validation. Contact, access, capacity and publication checks remain part of actual submission.
- Live checks cover lower/higher rating paths, conditional follow-up visibility, calculations, required questions, structured signature/matrix answers, another workspace's denial, saved settings, revision readback and stale-edit rejection. No real subscriber or third-party service was used.
- Populated browser verification exposed a stale 2,500-response helper caption; it is removed. The Results question count now uses actual questions rather than expanded matrix rows. Sampling notices remain conditional on actual sampling.
- Screenshot fixtures include 5,001 tracked form visitors, 2,605 completed responses and populated answer distributions. These are synthetic local evidence, not production customer statistics.

### Responsive evidence and export response checkpoint

- Captured 32 desktop/mobile screenshots on a separate asset branch, including populated form and waitlist analytics, builder controls, cloning and use-case flows. Screenshot images are excluded from this feature diff.
- Narrow acquisition panels now use a compact channel legend instead of clipped external doughnut labels. Mobile audience maps no longer reserve desktop-height blank space. Browser checks verified legend visibility and no page overflow.
- Public low/high rating paths completed successfully and persisted calculated scores 40/100 with the conditional follow-up included/omitted respectively. Browser checks also verified blocked-date text drafts, invalid-date feedback and valid date-list commits.
- CSV invalid-question-ID errors use the standard failed API envelope, preserving error code, message and rate-limit budget headers.

### Matrix rules and contact-only calculations review

- Matrix Has an answer rules recognize selected rows, preserve visible follow-ups, and keep empty matrices unanswered. Field-aware normalization prevents row IDs such as city/start from being mistaken for address/date structures.
- Contact-only forms retain calculated answers; calculation-free forms still return empty custom answers, and invalid formulas fail validation. Unsupported matrix randomization is hidden.
- MCP cloning explicitly limits expectedRevision to the page/form snapshot. New clones report copied row preferences; recovered receipts report current destination preferences. Creators must inspect these before publishing.
- Inline regression checks, lint, format and prose checks passed. Historical question-ID reuse in CSV remains ambiguous and requires further work; deployment/downgrade compatibility remains a rollout prerequisite.

### Legacy publication compatibility checkpoint

- Publication serialization omits an unused empty calculations array in both publish and content rollback. Configured calculations and all other feature data are preserved.
- Verified all 30 legacy templates against the actual main-branch schema: parsed head snapshots previously failed that reader; serialized legacy snapshots pass. Configured calculations remain valid for the current reader.
- Inline orchestration checks confirmed publish and rollback pass the compatible representation to storage, with mocked authorization/entitlement and database dependencies. Lint/format checks pass; no local production build was run.
- This reduces unnecessary legacy publication breakage. It does not make new matrix/signature/calculation features readable by old runtimes or migrate respondent drafts across publication revisions. The rollout prerequisites remain in force.

### Historical export provenance checkpoint

- New public submissions and partial saves retain the trusted publication revision per answer; client-supplied revision metadata is ignored.
- Added `format=csv&layout=answers`: a fixed-schema answer-per-row export, paginated by responses, with publication revision, saved question label/type and explicit unversioned status for earlier data. No 80-question column ceiling applies to this layout.
- Wide export refuses historical/unversioned answers with a recovery error rather than silently joining reused IDs. Invalid question selectors retain the standard 400 error envelope.
- Inline checks cover reused IDs across revisions, missing provenance, 150 questions, CSV formula protection, empty headers, trusted provenance and wide-layout guards. Lint, format and prose checks pass. Live REST verification now passes pagination, revision identity, formula protection, invalid selectors, unauthenticated access and workspace isolation.

### Export and review parity checkpoint — 23 December 2026

- Recreated the isolated QA database from all 14 migrations. Live exports cover 155 responses with 153 distinct question IDs across bounded pages; historical revisions and unversioned answers remain distinct.
- Repeating groups retain full JSON in answer exports and have a linked cell layout with stable parent, row and column identities. CSV pages are capped at 64 responses with explicit next-offset headers; MCP CSV pages are capped at 32.
- MCP answer/group exports passed live pagination and workspace-denial checks.
- Dashboard, REST and MCP reviews share one implementation. Live checks passed assignment, decision history, stale review and answer revisions, invalid assignees, read-only key denial, member-role denial and workspace isolation. Dashboard readback confirmed the record saved through REST.
- A canceled capacity response loses correction access. A new submission then reserved the released last place, with exactly one active reservation in database readback. The earlier concurrent last-seat check produced one success and one conflict.
- Additional live submission checks passed cross-browser draft promotion, old-link invalidation, two same-response corrections, stale correction conflicts, correction expiry, international addresses, leap days and invalid/reversed date ranges. These checks use synthetic local data with no external delivery destinations.
- Provider readback, the broader issue acceptance reconciliation and the remaining parity work are still open. This checkpoint does not claim merge readiness.

### Response filters and mobile review checkpoint

- Browser checks at 320, 390, 768, 1024, 1280, 1440 and 1920 pixels found no builder page overflow. Mobile outline Escape returns focus to its trigger. Keyboard question creation, distinct-ID duplication, reorder, removal undo and saved-state reload passed with database readback.
- Response drawers use full mobile width. Saved labels and types take precedence over today's question definition in the drawer and print view; table previews preserve a changed saved label. Exact question-ID matching avoids collapsing IDs that differ by case.
- Shared filter predicates now serve the dashboard and the new REST/MCP response-query paths. Live checks cover exact answers, numeric ranges, scores, tags, inclusive UTC dates, submission state, assignment, invalid dates/ranges, stale question IDs and page limits.
- Dashboard, REST and MCP matched the same selected response. REST and MCP answer CSV were identical. Under a synthetic Free plan, locked rows were excluded from dashboard and REST lists and CSV totals/content.
- Dashboard wide exports reject ambiguous historical definitions with a recovery message. Download answer history and linked group downloads preserve provenance and stable row/column identity. Live exports passed formula protection and historical-label checks.
- Saved views accept the full supported question-ID length. Wider parity and external-provider verification remain open; this is not a merge-readiness claim.
