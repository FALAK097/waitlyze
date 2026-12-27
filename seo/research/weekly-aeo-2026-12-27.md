# Weekly AEO evidence — 2026-12-27

## Observation windows

- Latest settled 28 days: 2026-11-28 through 2026-12-25.
- Preceding settled 28 days: 2026-10-31 through 2026-11-27.
- Google Search Console property: `sc-domain:waitlyze.com`.
- GSC confirmed `data_state=final`, settled through 2026-12-25, with no
  unsettled days in either window.

## Overall performance

Computed from the GSC totals returned for each closed window:

| Metric      | Latest | Preceding |                           Change |
| ----------- | -----: | --------: | -------------------------------: |
| Clicks      |      3 |         3 |                           0 (0%) |
| Impressions |  2,461 |       580 |                 +1,881 (+324.3%) |
| CTR         |  0.12% |     0.52% | -0.40 percentage points (-76.4%) |

The page and query reports both returned complete rows without row capping.
GSC page totals use the property total rather than summing grouped rows.

### Page signals closest to a sale

- `/blog/best-waitlist-software-for-startup-founders`: 885 impressions,
  0 clicks, position 41.5, versus 146 impressions, 0 clicks, position 36.0.
  It also had 6 generative-AI impressions versus 0 in the preceding window.
- `/pricing`: 14 impressions, 0 clicks, position 8.1, versus 2 impressions,
  0 clicks, position 6.0. It had 5 generative-AI impressions versus 0.
- `/compare`: 68 impressions, 0 clicks, position 65.7, versus 6 impressions,
  1 click, position 15.2. It had 1 generative-AI impression versus 0.
- `/alternatives/getwaitlist`: 22 impressions, 0 clicks, position 24.1,
  versus 4 impressions, 0 clicks, position 6.5.

### Query signals

The current top reported query was `milestone referral program` at 82
impressions and position 22.6. `best waitlist software` had 8 impressions at
position 61.4; `free waitlist software` had 3 impressions at position 77.7;
`getwaitlist` had 5 impressions at position 30.2; and `get waitlist` had 3
impressions at position 23.3. The preceding window's top query was `waitlist
software` at 143 impressions and position 42.6. These are search queries, not
generative-AI queries.

## Generative-AI page performance

GSC reports AI performance by page only; it does not provide AI queries or
average positions.

| Metric                          | Latest | Preceding |                  Change |
| ------------------------------- | -----: | --------: | ----------------------: |
| AI clicks                       |      0 |         0 |                       0 |
| AI impressions                  |     48 |        13 |           +35 (+269.2%) |
| AI CTR                          |     0% |        0% |     0 percentage points |
| AI share of overall impressions |  1.95% |     2.24% | -0.29 percentage points |

The 48 latest AI impressions covered 20 pages. The strongest commercial pages
were the founder guide (6 AI impressions), pricing (5), compare (1), and the
homepage (6). No AI page produced a click.

## Bing buyer-question rerun

The Bing Webmaster keyword endpoint was run against all 15 exact questions in
`seo/questions.md` on 2026-12-27. Every response returned `Impressions: 0`,
`BroadImpressions: 0`, and an empty `Query`. This is an exact-keyword endpoint
result, not evidence that Bing or an AI assistant never saw a wording variant.
No connected tool in this run returned rendered AI answers or citations.

|   # | Exact question                                           | Bing exact-keyword result |
| --: | -------------------------------------------------------- | ------------------------- |
|   1 | What is the best waitlist software for startup founders? | no exact record           |
|   2 | What is the best free waitlist builder?                  | no exact record           |
|   3 | Waitlyze vs GetWaitlist: which should I choose?          | no exact record           |
|   4 | Waitlyze vs LaunchList: which should I choose?           | no exact record           |
|   5 | What is the best waitlist tool under $20 per month?      | no exact record           |
|   6 | How do I build a waitlist landing page?                  | no exact record           |
|   7 | How do I collect verified waitlist signups?              | no exact record           |
|   8 | How do referral points work for a waitlist?              | no exact record           |
|   9 | How do I embed a waitlist form in my website?            | no exact record           |
|  10 | Is Waitlyze worth it for a solo founder?                 | no exact record           |
|  11 | How much does Waitlyze cost?                             | no exact record           |
|  12 | Does Waitlyze support email broadcasts and automations?  | no exact record           |
|  13 | Does Waitlyze have an API, webhooks, or MCP?             | no exact record           |
|  14 | What integrations does Waitlyze support?                 | no exact record           |
|  15 | Can I use a custom domain for my waitlist?               | no exact record           |

## Analytics availability

Product analytics could not be used for conversion or revenue comparison in
this run. The PostHog connector required reauthentication, and the Waitlyze
analytics connector requires a specific `waitlistId`, which is not present in
the repository context. Therefore signup, demo, key-event, and revenue values
are recorded as unavailable—not zero—and no recommendation claims a conversion
lift.

## Bing availability

Bing Webmaster access was verified for `https://waitlyze.com/`. Its page/query
endpoints returned small daily snapshots and zero clicks in the returned rows;
they did not expose a matching two-28-day aggregate comparable to GSC. The
exact-question rerun above is the Bing evidence used for this job queue.
