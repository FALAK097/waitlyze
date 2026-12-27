import { WAITLYZE_PRICING } from "@/lib/billing/pricing.mjs";
import { SITE_URL } from "@/lib/site-metadata";

export function breadcrumbSchema(items) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map(({ label, href }, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: label,
      item: `${SITE_URL}${href}`,
    })),
  };
}
export const RESEARCHED_ON = "December 27, 2026";

/**
 * Feature levels drive the status marker shown beside every value.
 * - included: available on the free or entry plan
 * - paid: available, but only on a paid tier
 * - limited: available in a reduced form
 * - none: not offered for this use case
 */
export const FEATURE_LEVELS = {
  included: "Included",
  paid: "Paid plan",
  limited: "Limited",
  none: "Not offered",
};

export const featureRows = [
  {
    key: "pageBuilder",
    label: "Hosted page builder",
    hint: "Design and publish a page without your own site.",
  },
  {
    key: "referrals",
    label: "Referral program",
    hint: "Personal share links that move people up the list.",
  },
  {
    key: "email",
    label: "Audience email",
    hint: "Broadcasts and follow-ups to your list.",
  },
  {
    key: "analytics",
    label: "Launch analytics",
    hint: "Visitors, signups, conversion, and sources.",
  },
  {
    key: "customDomain",
    label: "Custom domain",
    hint: "Serve the hosted page from your own domain.",
  },
  {
    key: "api",
    label: "API access",
    hint: "Collect signups or sync data from your own stack.",
  },
];

export const pricingRows = [
  { key: "freePlan", label: "Free starting point" },
  { key: "price", label: "Lowest paid plan" },
  { key: "model", label: "Pricing model" },
];

export const waitlyze = {
  name: "Waitlyze",
  slug: "waitlyze",
  logo: "/web-app-manifest-192x192.png",
  price: `${WAITLYZE_PRICING.pro.monthly.formatted}/mo or ${WAITLYZE_PRICING.pro.annual.formatted}/yr`,
  freePlan: "1 workspace, 1 waitlist + 3 forms, 500 visible responses/mo (unlimited collected)",
  model: "Flat price per workspace",
  entryMonthly: WAITLYZE_PRICING.pro.monthly.amount,
  entryAnnual: WAITLYZE_PRICING.pro.annual.amount,
  features: {
    pageBuilder: { level: "included", label: "Waitlists + Conversational Forms" },
    referrals: { level: "included", label: "Every plan" },
    email: { level: "included", label: "Every plan · own sender + receipts" },
    analytics: { level: "included", label: "Waitlist + Form Insights" },
    customDomain: { level: "paid", label: "Pro" },
    api: { level: "included", label: "API + 70 MCP tools" },
  },
  plans: [
    {
      name: "Free",
      price: "$0",
      cadence: "forever",
      items: [
        "1 workspace: 1 waitlist + 3 conversational/multi-step forms",
        "500 visible responses/month (unlimited collection, never cuts off)",
        "All 18 field types, conditional logic, lead scoring & 10 MB uploads",
        "Email tools & respondent receipts with your own sender",
      ],
    },
    {
      name: "Pro",
      price: WAITLYZE_PRICING.pro.monthly.formatted,
      cadence: `per month, or ${WAITLYZE_PRICING.pro.annual.formatted} per year`,
      items: [
        "Unlimited workspaces, waitlists, forms, responses & team members",
        "Partial draft capture, 50 MB uploads, custom domains & unbranded",
      ],
    },
  ],
};

export const waitlyzeHighlights = [
  {
    icon: "page",
    title: "A hosted page, not just a form",
    copy: "Start from a template, edit in a live preview, and publish to a hosted link or embed. Drafts stay private until you publish, and you can roll back.",
  },
  {
    icon: "shield",
    title: "Referrals that only count real people",
    copy: "When verification is enabled, referred signups must confirm their email before earning credit, and optional Cloudflare Turnstile protects forms from bots.",
  },
  {
    icon: "mail",
    title: "Email to people who asked for it",
    copy: "Welcome messages, reminders, and broadcasts go only to verified subscribers who opted in, from your own verified sender.",
  },
  {
    icon: "analytics",
    title: "Analytics that explain the launch",
    copy: "Visitors, signups, conversion, and verification, with breakdowns by source, device, geography, and landing page.",
  },
  {
    icon: "code",
    title: "Fits into your stack",
    copy: "Scoped API keys for server-side signups, signed webhooks, email tools with your own sender, and selected app automations.",
  },
  {
    icon: "source",
    title: "Open source, and your list stays yours",
    copy: "Read the code on GitHub, import an existing list, and export subscribers to CSV whenever you need.",
  },
];

export const competitors = [
  {
    name: "GetWaitlist",
    whereTheyWinToday:
      "If you already have a mature website and only need a drop-in widget with unlimited signups, GetWaitlist's $15/mo Basic plan is still a strong, focused choice. Note that new accounts get a 7-day trial rather than a free plan, hiding how many people are ahead starts at $50/mo Advanced, and custom email/branding and own-domain sending sit on the $250/mo Pro tier.",
    whoShouldPickThemSummary:
      "Teams that already built their own marketing pages and just need a drop-in widget with referral leaderboards and custom questions.",
    slug: "getwaitlist",
    researchedOn: "December 27, 2026",
    logo: "/competitors/getwaitlist.png",
    category: "Signup widget",
    price: "$15/mo",
    freePlan: "None for new accounts",
    freePlanAnswer:
      "No. GetWaitlist closed its free tier to accounts created after June 12, 2025; new accounts get a 7-day trial and paid plans start at $15 a month.",
    model: "Flat feature tiers",
    entryMonthly: 15,
    features: {
      pageBuilder: { level: "limited", label: "Widget only" },
      referrals: { level: "paid", label: "Basic · $15/mo" },
      email: { level: "paid", label: "Basic · $15/mo" },
      analytics: { level: "paid", label: "Advanced on Pro · $250/mo" },
      customDomain: { level: "none", label: "Not for hosted pages" },
      api: { level: "paid", label: "Basic · $15/mo" },
    },
    summary:
      "GetWaitlist is built around a signup widget that you place on a site you already have. Waitlyze gives you the hosted page as well as the list, with a free plan and analytics on every plan.",
    pricingStory:
      "Flat feature tiers with unlimited signups on the $15/mo Basic plan. New accounts get a 7-day trial instead of a free plan; hiding queue counts requires Advanced ($50/mo), and custom email templates or sending from your own domain require Pro ($250/mo).",
    bestFor: "Teams that already have a site and mainly need a capable signup widget.",
    verdict:
      "Choose Waitlyze when the hosted page and the launch workspace matter as much as the form.",
    chooseWaitlyze: [
      "You don’t have a site yet and want a polished hosted page today",
      "You want to start free and only pay once the launch is working",
      "You want launch analytics without jumping to a high tier",
    ],
    chooseThem: [
      "Your marketing site already exists and you only need a widget",
      "You want unlimited signups on the first paid plan",
      "Your team is comfortable wiring the widget into its own pages",
    ],
    strengths: [
      "Unlimited signups on its entry paid plan",
      "Referral leaderboards and custom questions",
      "API and webhook access on Basic",
    ],
    tradeoffs: [
      "No free plan for new accounts (free tier closed June 12, 2025)",
      "Hiding queue counts starts at $50/mo Advanced; custom email and branding at $250/mo Pro",
      "The hosted experience centers on its widget; advanced analytics and team access sit on higher tiers",
    ],
  },
  {
    name: "LaunchList",
    whereTheyWinToday:
      "If your launch relies on complex referral scoring, trust and fraud checks, or an MCP server with 40 tools on every plan, LaunchList offers a broader toolkit today. Its free plan (100 contacts) includes referrals, API and MCP, and Collect starts at $9/mo for 500 contacts, but paid plans scale with the contacts you hold.",
    whoShouldPickThemSummary:
      "Growth marketers and campaign organizers who want detailed referral mechanics, gamified rewards, and integrations with their existing automation stack.",
    slug: "launchlist",
    researchedOn: "December 27, 2026",
    logo: "/competitors/launchlist.png",
    category: "Waitlist and referral builder",
    price: "$9/mo",
    freePlan: "100 contacts",
    freePlanAnswer: "Yes. LaunchList’s free plan covers up to 100 contacts.",
    model: "Priced by contacts",
    entryMonthly: 9,
    features: {
      pageBuilder: { level: "included", label: "Free plan" },
      referrals: { level: "included", label: "Free plan" },
      email: { level: "paid", label: "Collect · $9/mo" },
      analytics: { level: "included", label: "Included" },
      customDomain: { level: "paid", label: "Collect · $9/mo" },
      api: { level: "included", label: "Every plan" },
    },
    summary:
      "LaunchList is a broad waitlist builder with deep referral mechanics and many integrations. Waitlyze trades some of that breadth for a calmer workflow and a flat workspace price that doesn’t climb with every new contact.",
    pricingStory:
      "Plans are sized by contacts: Free covers 100 contacts, Collect starts at $9/mo for 500 contacts and reaches $19/mo for 2,000–10,000 contacts (campaign emails up to 1× your contacts per month, capped at 5,000 on Collect), while Launch ($59/mo at 10,000 contacts) adds automations, a custom email domain, and branding removal. Free-plan pages stay live but ask search engines not to index them.",
    bestFor:
      "Launches that need deep referral mechanics, trust scoring, and many integration options.",
    verdict:
      "Choose Waitlyze when predictable workspace pricing and a focused launch workflow matter more than the broadest referral toolkit.",
    chooseWaitlyze: [
      "You expect the list to grow and want the price to stay flat",
      "You prefer a focused workflow over a long settings list",
      "You want teammates, analytics, and email under one simple plan",
    ],
    chooseThem: [
      "You need advanced referral rewards and trust scoring",
      "You rely on a wide range of ready-made integrations",
      "Your list will stay small enough for the lower contact tiers",
    ],
    strengths: [
      "Strong page and form builder",
      "Referral rewards and trust checks",
      "MCP server with 40 tools on every plan",
      "Free plan includes referrals, API, and trust scoring",
    ],
    tradeoffs: [
      "Price grows with contact count",
      "Automations, branding removal, and own-domain email start at Launch ($59/mo at 10,000 contacts)",
      "Free-plan pages ask search engines not to index them",
      "Its larger feature surface can be more than a simple launch needs",
    ],
  },
  {
    name: "Prefinery",
    whereTheyWinToday:
      "If you are an established brand running a large-scale referral program with sophisticated rule-based email automations, webhook payloads, and multi-tier rewards, Prefinery has over a decade of dedicated campaign infrastructure. They offer deeper enterprise campaign configuration and unlimited email sends on published plans.",
    whoShouldPickThemSummary:
      "Established teams and marketing departments with the budget ($49 to $249+/mo) for a dedicated referral marketing platform with enterprise campaign controls.",
    slug: "prefinery",
    researchedOn: "December 27, 2026",
    logo: "/competitors/prefinery.png",
    category: "Referral campaign platform",
    price: "$49/mo",
    freePlan: "14-day trial",
    freePlanAnswer: "No. Prefinery offers a 14-day trial, then paid plans start at $49 a month.",
    model: "Plan plus additional users",
    entryMonthly: 49,
    features: {
      pageBuilder: { level: "limited", label: "Embedded form only" },
      referrals: { level: "paid", label: "Lite · $49/mo" },
      email: { level: "paid", label: "Lite · $49/mo" },
      analytics: { level: "limited", label: "Basic on Lite" },
      customDomain: { level: "none", label: "Not for hosted pages" },
      api: { level: "paid", label: "Essentials · $249/mo" },
    },
    summary:
      "Prefinery is a mature referral campaign platform aimed at established teams with larger budgets. Waitlyze is built for founders who want a complete hosted launch page and a meaningful free plan.",
    pricingStory:
      "No permanent free plan: a 14-day trial (capped at 100 people) precedes Lite at $49/mo ($39/mo billed every six months) for 1,000 users, with $5/mo per additional 1,000 users. API, webhooks, branding removal, and team features start on Essentials at $249/mo for 10,000 users.",
    bestFor: "Established teams running referral-first campaigns with larger budgets.",
    verdict:
      "Choose Waitlyze when you need a complete hosted launch page and a meaningful free starting point.",
    chooseWaitlyze: [
      "You need a hosted page, not just a form to embed",
      "You want API access without a $249 plan",
      "You’re validating an idea and want to start free",
    ],
    chooseThem: [
      "Referral campaigns are the core of your growth plan",
      "You have the budget for a dedicated campaign platform",
      "You need mature campaign controls for a large audience",
    ],
    strengths: [
      "Mature referral campaign controls",
      "Unlimited emails on published plans",
      "API, webhooks, and integrations on Essentials and above",
    ],
    tradeoffs: [
      "No permanent free plan (14-day trial capped at 100 people)",
      "Starts at $49/mo; API, webhooks, and branding removal start at Essentials ($249/mo for 10,000 users)",
      "Hosted landing-page design is not the core product",
    ],
  },
  {
    name: "KickoffLabs",
    whereTheyWinToday:
      "If you are running viral giveaways, contests, sweepstakes, or need multi-variant A/B split testing to optimize landing page conversion, KickoffLabs is specialized for contest mechanics in ways Waitlyze is not designed to be. Their platform supports reward tiers, instant-win contests, and leaderboard scoring.",
    whoShouldPickThemSummary:
      "Campaign managers and event organizers running gamified giveaways, sweepstakes, or viral contests that need A/B testing and reward levels.",
    slug: "kickofflabs",
    researchedOn: "December 27, 2026",
    logo: "/competitors/kickofflabs.png",
    category: "Viral campaign builder",
    price: "$49/mo billed monthly",
    freePlan: "50 new leads per month",
    freePlanAnswer:
      "Yes, with limits: KickoffLabs’ free plan allows 50 new leads per month and hides extra leads from lists and exports until you upgrade, while campaign email sending is turned off on Free.",
    model: "Priced by new monthly leads",
    entryMonthly: 49,
    features: {
      pageBuilder: { level: "included", label: "Included" },
      referrals: { level: "included", label: "Free plan" },
      email: { level: "paid", label: "Starter · $49/mo" },
      analytics: { level: "paid", label: "Paid plans" },
      customDomain: { level: "paid", label: "Starter · $49/mo" },
      api: { level: "paid", label: "Paid plans" },
    },
    summary:
      "KickoffLabs is a campaign builder for giveaways, contests, and viral launches, with scoring and experimentation. Waitlyze is a simpler, product-first waitlist with lower, predictable workspace pricing.",
    pricingStory:
      "Plans are sized by new leads each month: Free covers 50 leads and keeps collecting beyond the allowance, but extra leads stay hidden from dashboard lists and exports until you upgrade, and campaign email sending is off on Free. Starter is $49/mo ($34/mo billed annually) for 1,000 new leads, Growth is $99/mo for 5,000, Business $179/mo for 10,000, and Enterprise $289/mo for 25,000. Starter, Growth, and Business move up a plan automatically if you exceed the lead allowance; Enterprise pays per extra 1,000 leads.",
    bestFor: "Giveaways, contests, and campaign teams that need scoring and experimentation.",
    verdict:
      "Choose Waitlyze for a simpler product waitlist with lower, predictable workspace pricing.",
    chooseWaitlyze: [
      "You’re launching a product, not running a contest",
      "You want a price that doesn’t move with monthly signup spikes",
      "You want email tools with your own sender on the free plan",
    ],
    chooseThem: [
      "You run giveaways or contests alongside your launch",
      "You want A/B testing and lead scoring built in",
      "You need several campaign types under one account",
    ],
    strengths: [
      "Campaign and landing-page tooling",
      "Reward levels and referral scoring",
      "A/B testing on Growth",
      "AnyForm adds referral sharing to an existing signup form",
    ],
    tradeoffs: [
      "Paid plans begin at $49/mo ($34/mo annual); 10,000 new leads a month costs $179/mo on Business",
      "Allowance is based on new leads each month; paid plans move up automatically, while Free hides extra leads until you upgrade",
      "Free plan turns off campaign email sending",
    ],
  },
  {
    name: "Viral Loops",
    whereTheyWinToday:
      "If you are looking beyond a pre-launch waitlist to an ongoing, multi-program referral engine (like a newsletter milestone program or in-app invite-a-friend loop), Viral Loops is built for that broader lifecycle. They offer battle-tested templates inspired by Dropbox and Robinhood for various post-launch growth stages.",
    whoShouldPickThemSummary:
      "Companies wanting a single referral platform for both pre-launch buzz and permanent post-launch customer referral programs.",
    slug: "viral-loops",
    researchedOn: "December 27, 2026",
    logo: "/competitors/viral-loops.png",
    category: "Referral marketing suite",
    price: "$49/mo",
    freePlan: "14-day trial, up to 10 participants",
    freePlanAnswer:
      "No. Viral Loops offers a 14-day trial limited to 10 participants, then paid plans start at $49 a month ($35/mo billed annually).",
    model: "Priced by participants",
    entryMonthly: 49,
    features: {
      pageBuilder: { level: "limited", label: "Template-based" },
      referrals: { level: "paid", label: "Start-up · $49/mo" },
      email: { level: "limited", label: "Notifications" },
      analytics: { level: "paid", label: "All paid plans" },
      customDomain: { level: "paid", label: "Plus plan" },
      api: { level: "paid", label: "Plus plan" },
    },
    summary:
      "Viral Loops is a referral marketing suite that covers customer referrals and lead generation as well as pre-launch waitlists. Waitlyze keeps the waitlist itself at the center of the launch.",
    pricingStory:
      "No permanent free plan; a 14-day trial covers 10 participants. Start-up is $49/mo ($35/mo annual) for 1,000 participants, Plus $139/mo ($99/mo annual) adds customer referral campaigns, custom domain and API access, and Growing $229/mo ($159/mo annual) adds double opt-in and branding removal. Participants are counted across all campaigns, and overage moves you up a plan.",
    bestFor: "Companies running several types of referral program beyond a pre-launch waitlist.",
    verdict:
      "Choose Waitlyze when the waitlist itself, not a general referral program, is the center of your launch.",
    chooseWaitlyze: [
      "Your goal is a pre-launch waitlist, not an ongoing referral program",
      "You want broadcasts and follow-ups, not just notification emails",
      "You want API access and a custom domain without a top-tier plan",
    ],
    chooseThem: [
      "You plan to run customer referral programs after launch",
      "You want many referral campaign templates in one tool",
      "Fraud controls across several programs matter to you",
    ],
    strengths: [
      "Multiple referral campaign templates",
      "Rewards and fraud controls",
      "Customer and lead-generation referral programs",
    ],
    tradeoffs: [
      "No permanent free plan (14-day trial, 10 participants)",
      "Pricing grows with total participants; 10,000 participants is $229/mo",
      "Custom domain and API/webhooks start on Plus ($139/mo); double opt-in and branding removal need Growing ($229/mo)",
    ],
  },
  {
    name: "Waitlister",
    whereTheyWinToday:
      "If you want an all-in-one waitlist with unlimited subscribers from the first paid tier ($19/mo), Waitlister now pairs that with a new AI-assisted page builder (Dec 2026), email automations, thank-you page layouts, and an official MCP server on every plan. Custom domains start at $29/mo and subscriber API, webhooks, and integrations at $49/mo.",
    whoShouldPickThemSummary:
      "Founders who want an established all-in-one waitlist product with an AI-assisted page builder, pre-set templates, and unlimited subscribers on the entry plan.",
    slug: "waitlister",
    researchedOn: "December 27, 2026",
    logo: "/competitors/waitlister.png",
    category: "All-in-one waitlist",
    price: "$19/mo",
    freePlan: "100 subscribers",
    freePlanAnswer: "Yes. Waitlister’s free plan covers up to 100 subscribers.",
    model: "Flat feature tiers",
    entryMonthly: 19,
    features: {
      pageBuilder: { level: "included", label: "Free plan" },
      referrals: { level: "paid", label: "Launch · $19/mo" },
      email: { level: "paid", label: "Launch · $19/mo · 2,500 sends" },
      analytics: { level: "included", label: "Included" },
      customDomain: { level: "paid", label: "Pro · $29/mo" },
      api: {
        level: "limited",
        label: "Account API on every plan; subscriber data API on Growth",
      },
    },
    summary:
      "Waitlister is a polished all-in-one waitlist with a page builder, referrals, and email. Waitlyze is the closest match in shape, with referrals, email through your own sender, and API access on the free plan, plus team controls and a lower annual price.",
    pricingStory:
      "Flat feature tiers with unlimited subscribers on paid plans: Launch $19/mo adds referrals and 2,500 emails/mo, Pro $29/mo adds a custom domain, Growth $49/mo adds 10,000 emails/mo, custom email domain, integrations, webhooks and subscriber API, and Business $129/mo adds more team members. The free plan covers 100 subscribers without referrals or email.",
    bestFor: "Founders who want a polished all-in-one waitlist with generous subscriber limits.",
    verdict:
      "Choose Waitlyze when you want referrals and API access from day one, team controls, and a lower annual price.",
    chooseWaitlyze: [
      "You want referrals running on the free plan",
      `You want a custom domain and API access for ${WAITLYZE_PRICING.pro.monthly.formatted} a month`,
      "You want teammates with editing, publishing, and email permissions",
    ],
    chooseThem: [
      "You prefer its templates and editor",
      "You want unlimited subscribers on the first paid plan",
      "You don’t need referrals until you’re ready to pay",
    ],
    strengths: [
      "Unlimited subscribers on paid plans",
      "AI-assisted page builder, referrals, email automations, and MCP in one product",
      "Clear flat plan pricing",
    ],
    tradeoffs: [
      "Referrals, email, and confirmation start on the $19 Launch plan; the free plan has no referrals or email",
      "Custom domains need the $29 Pro plan",
      "Subscriber-data API, webhooks, and integrations require Growth ($49/mo)",
    ],
  },
  {
    name: "Typeform",
    group: "forms",
    researchedOn: "December 27, 2026",
    whereTheyWinToday:
      "If you need Typeform's mature 400+ marketplace integrations, embedded video/audio prompts, AI Landing Pages, or an official MCP server with ChatGPT/Claude workflows, Typeform offers an established form ecosystem. It is also moving upmarket into research and enterprise workflows, and charges $79–$129/mo for larger monthly response buckets. Teams already wired into legacy Typeform CRM connectors should stay unless response-cap billing is hurting.",
    whoShouldPickThemSummary:
      "Larger brand and marketing teams prioritizing video questions and legacy CRM connectors with budgets for response-capped pricing.",
    slug: "typeform",
    pricingSource: "https://www.typeform.com/pricing",
    logo: "/competitors/typeform.svg",
    category: "Conversational form builder",
    price: "$39/mo ($28/mo annual)",
    freePlan: "10 responses/mo",
    freePlanAnswer:
      "Typeform's free plan caps accounts at 10 pooled responses per month across all forms.",
    model: "Pooled response caps & per-seat tiers",
    entryMonthly: 39,
    features: {
      pageBuilder: { level: "included", label: "Conversational flows" },
      referrals: { level: "none", label: "Not built-in" },
      email: { level: "limited", label: "Basic notifications" },
      analytics: { level: "included", label: "Completion metrics (drop-off on Business)" },
      customDomain: { level: "paid", label: "Custom subdomain on Plus ($79/mo)" },
      api: { level: "included", label: "Create & Responses API" },
    },
    summary:
      "Typeform pioneered one-question-at-a-time conversational forms and now pushes AI Landing Pages (Oct 2026), ChatGPT/Claude workflows, and an MCP server, while keeping steep monthly response caps ($39/mo for 100 responses, $79/mo for 1,000 responses, $129/mo for 10,000 responses). Waitlyze delivers conversational forms, multi-step intake, and viral waitlists with 500 visible responses/mo on Free (unlimited collection) and flat $15/mo Pro pricing.",
    pricingStory:
      "Checked December 17, 2026: Typeform Free is capped at 10 responses/month. On base plans, Typeform Basic is $39/mo ($28/mo billed annually, 1 seat) with 100 included responses/month (Basic also supports paid additional response allowances up to 750/month) vs Waitlyze Free ($0 for 500 visible responses/month). Comparing base tiers at 1,000 responses/month, Typeform Plus is $79/mo ($56/mo billed annually, 3 seats, branding removal & custom subdomain) vs Waitlyze Pro ($15/mo, $119/yr for unlimited). Typeform Business is $129/mo ($91/mo annual) for 10,000 responses/month and drop-off analysis.",
    bestFor: "Brand teams needing video prompts and deep legacy CRM connectors.",
    verdict:
      "Choose Waitlyze when you want conversational forms, conditional logic, and waitlists without response-cap billing jumps at 100, 500, or 1,000 monthly responses.",
    chooseWaitlyze: [
      "500 visible responses/mo Free (never shuts off) vs Typeform's 10/mo cap",
      `Flat ${WAITLYZE_PRICING.pro.monthly.formatted}/mo (${WAITLYZE_PRICING.pro.annual.formatted}/yr) vs Typeform Plus at $79/mo for 1,000 responses/mo & branding removal`,
      "Combines waitlists + conversational forms + Form Insights + broadcasts in one workspace",
    ],
    chooseThem: [
      "You rely on embedded video/audio prompts inside questions",
      "You already have a paid legacy Typeform CRM integration running and don't want to migrate",
    ],
    strengths: [
      "Polished one-question-at-a-time UX",
      "Large third-party connector marketplace",
      "AI Landing Pages, ChatGPT/Claude workflows, and an MCP server (2026)",
    ],
    tradeoffs: [
      "10 responses/mo Free ceiling and 100/mo included Basic allowance require add-on allowances (up to 750/mo on Basic) or upgrading to $79/mo Plus",
      "Custom subdomain and branding removal require Plus ($79/mo); drop-off analytics require Business ($129/mo)",
      "No built-in referral waitlists or launch broadcast suite",
    ],
  },
  {
    name: "Jotform",
    group: "forms",
    whereTheyWinToday:
      "If your organization specifically requires signed HIPAA BAAs, native payment collection inside forms, or automated PDF document approval workflows, Jotform serves regulated enterprise intake cleanly.",
    whoShouldPickThemSummary:
      "Healthcare, legal, and operations teams needing PDF e-signatures, native payment processors, or HIPAA add-ons.",
    slug: "jotform",
    researchedOn: "December 27, 2026",
    pricingSource: "https://www.jotform.com/pricing/",
    logo: "/competitors/jotform.svg",
    category: "Form & workflow suite",
    price: "$39/mo",
    freePlan: "5 forms, 100 submissions/mo",
    freePlanAnswer: "Yes. Jotform Free includes 5 forms and up to 100 monthly submissions.",
    model: "Monthly submission + storage caps",
    entryMonthly: 39,
    features: {
      pageBuilder: { level: "included", label: "Classic & Card forms" },
      referrals: { level: "none", label: "Not built-in" },
      email: { level: "limited", label: "Autoresponders only" },
      analytics: { level: "limited", label: "Form analytics" },
      customDomain: { level: "paid", label: "Enterprise only" },
      api: { level: "included", label: "REST API" },
    },
    summary:
      "Jotform packs massive enterprise widget breadth (PDFs, approvals, HIPAA tiers) plus AI Agents, workflow automation, and healthcare intake integrations. Its free plan is limited to 5 forms and 100 monthly submissions, and paid tiers jump quickly to $39–$99+/mo. Waitlyze gives startups fast conversational forms plus full viral waitlists at $15/mo flat.",
    pricingStory:
      "Starter allows 100 monthly submissions with Jotform branding; Bronze starts at $39/mo (annual ~$34/mo) for 1,000 submissions; custom domains sit on Enterprise.",
    bestFor: "Teams needing PDF workflows, payment collection, or Enterprise HIPAA.",
    verdict:
      "Choose Waitlyze for modern editorial UX, zero submission-cutoff anxiety, and custom domains at $15/mo.",
    chooseWaitlyze: [
      "Custom domains & remove branding on $15/mo Pro (vs Jotform Enterprise)",
      "Unlimited response collection on Free with 500 visible/mo",
      "Unified waitlists, referrals, broadcasts, and Form Insights",
    ],
    chooseThem: [
      "You need native Stripe/Square checkout fields or e-sign PDFs",
      "You require a HIPAA compliance plan",
    ],
    strengths: [
      "10,000+ template ecosystem and native PDF generator",
      "Built-in payment and approval widgets",
      "AI Agents, workflow automation, and healthcare intake integrations (2026)",
    ],
    tradeoffs: [
      "Custom domains restricted to Enterprise contracts",
      "Submission caps tighten fast on Bronze and Silver plans",
    ],
  },
  {
    name: "Fillout",
    group: "forms",
    whereTheyWinToday:
      "If your forms need to update existing records two-way inside Notion or Airtable—or render embedded Calendly-style booking slots natively inside a question—Fillout leads in database-connected workflows.",
    whoShouldPickThemSummary:
      "Ops teams building Notion or Airtable portals with native scheduling slots inside forms.",
    slug: "fillout",
    researchedOn: "December 27, 2026",
    pricingSource: "https://www.fillout.com/pricing",
    logo: "/competitors/fillout.svg",
    category: "Connected form builder",
    price: "$19/mo",
    freePlan: "1,000 responses/mo",
    freePlanAnswer: "Yes. Fillout includes up to 1,000 responses per month on Free.",
    model: "Response caps & white-label tiers",
    entryMonthly: 19,
    features: {
      pageBuilder: { level: "included", label: "Multi-page forms" },
      referrals: { level: "none", label: "Not built-in" },
      email: { level: "limited", label: "Basic receipts" },
      analytics: { level: "included", label: "Drop-off & field stats" },
      customDomain: { level: "paid", label: "Business · $89/mo" },
      api: { level: "included", label: "REST API on Free" },
    },
    summary:
      "Fillout excels at two-way Airtable/Notion record editing with a generous 1,000/mo free cap, while custom domains require its $89/mo Business plan. Waitlyze bundles conversational forms, referral waitlists, custom domains, and API/MCP for $15/mo flat.",
    pricingStory:
      "Starter is $19/mo ($15/mo billed annually) for 2,000 responses; Pro is $49/mo ($40/mo annual) for 5,000 responses and branding removal; Business is $89/mo ($75/mo annual) for unlimited responses, custom domains, and drop-off analytics. Free includes 1,000 responses/mo with unlimited seats and a 20 MB file limit.",
    bestFor: "Airtable and Notion builders creating database portals and schedulers.",
    verdict:
      "Choose Waitlyze when you need launch waitlists, custom domains at $15/mo, open-source transparency, and MCP access.",
    chooseWaitlyze: [
      "Custom domain included on $15/mo Pro vs Fillout Business ($89/mo)",
      "Built-in referral waitlists, K-factor, and cohort broadcasts",
      "Open-source MIT codebase with 70-tool MCP server",
    ],
    chooseThem: [
      "You need native Airtable/Notion record updates inside the form",
      "You need embedded interactive meeting scheduling fields",
    ],
    strengths: ["Best-in-class Airtable and Notion database sync", "Generous 1,000/mo free tier"],
    tradeoffs: [
      "Custom domains locked at $89/mo Business",
      "No viral waitlist referrals or subscriber broadcast tools",
    ],
  },
  {
    name: "Tally",
    group: "forms",
    researchedOn: "December 27, 2026",
    whereTheyWinToday:
      "If you want Notion-doc editing ergonomics with unlimited free forms and submissions (under fair use)—and do not need waitlists, referral leaderboards, or email broadcasts—Tally has the strongest pure-free form tier. Teams that already run their workflows on Tally Free without needing custom domains, branding removal, or verified waitlists should stay with Tally.",
    whoShouldPickThemSummary:
      "Solo creators and small teams who love doc-style editing, need more than 500 visible monthly responses at $0, and do not need launch waitlists or audience broadcasts.",
    slug: "tally",
    pricingSource: "https://tally.so/pricing",
    logo: "/competitors/tally.svg",
    category: "Minimalist doc-style forms",
    price: "$29/mo ($290/yr)",
    freePlan: "Unlimited forms & responses (fair use)",
    freePlanAnswer:
      "Yes. Tally includes unlimited forms and responses on its free tier under its fair use policy, with Tally branding and 10 MB per-file uploads.",
    model: "Free core; $29/mo Pro · $89/mo Business",
    entryMonthly: 29,
    features: {
      pageBuilder: { level: "included", label: "Doc-style builder" },
      referrals: { level: "none", label: "Not built-in" },
      email: { level: "limited", label: "Notifications only" },
      analytics: { level: "limited", label: "Summary metrics (Pro for GA/Pixel)" },
      customDomain: { level: "paid", label: "Pro · $29/mo" },
      api: { level: "included", label: "Webhooks & API" },
    },
    summary:
      "Tally is well-loved for Notion-like form authoring at $0 (with custom domains, branding removal, and unlimited team seats on Tally Pro at $29/mo or $290/yr, and email verification on Business at $89/mo). Tally added new MCP tools (Dec 9, 2026), a Perplexity connector (Dec 15, 2026), and ChatGPT SSO (Nov 27, 2026); its MCP server is free on every plan. Waitlyze brings Conversational Typeform-style flows, full Waitlists + Referrals, double opt-in verification, NPS Insights, Broadcasts, and Pro at nearly half the monthly price ($15/mo).",
    pricingStory:
      "Checked December 16, 2026: Tally Free covers unlimited standard submissions with Tally branding and 10 MB uploads. Tally Pro is $29/mo ($290/yr, ~$24/mo) for branding removal, custom domains, unlimited team seats, partial submissions, custom CSS, and custom email domains. Tally Business is $89/mo ($890/yr, ~$74/mo) and adds respondent email verification, data retention controls, and 90-day version history.",
    bestFor: "Creators who want Notion-style free forms without waitlists or broadcasts.",
    verdict:
      "Choose Waitlyze when you need both waitlists + forms, conversational UX, email verification + broadcasts, and $15/mo Pro features; stay with Tally if you only need free unlimited standard forms in a doc-style editor.",
    chooseWaitlyze: [
      `Pro is ${WAITLYZE_PRICING.pro.monthly.formatted}/mo (${WAITLYZE_PRICING.pro.annual.formatted}/yr) vs Tally Pro at $29/mo ($290/yr)`,
      "Email verification is included on Free & Pro (Tally gates email verification on its $89/mo Business plan)",
      "True 1-by-1 Typeform-style conversational mode + full landing blocks, viral referrals, broadcasts, and MCP tools",
    ],
    chooseThem: [
      "You need >500 visible responses/mo purely on a $0 tier for standard surveys and don't mind Tally branding",
      "You strongly prefer typing forms inside a Notion-like document canvas and don't need waitlists or broadcasts",
    ],
    strengths: [
      "Unlimited free submissions for standard forms (under fair use)",
      "Fast Notion-inspired authoring and flat-rate unlimited team seats on Pro",
      "Free MCP server with ChatGPT, Claude, and Perplexity connectors (Dec 2026)",
    ],
    tradeoffs: [
      "Pro upgrade costs $29/mo (nearly double Waitlyze Pro) and email verification requires $89/mo Business",
      "No waitlist referral engine, fraud review, or cohort broadcasts",
    ],
  },
  {
    name: "Google Forms",
    group: "forms",
    whereTheyWinToday:
      "For internal company polls or classroom quizzes inside Google Workspace where zero visual branding, custom domains, or conversational UX is acceptable, Google Forms costs $0 and drops straight into Google Sheets.",
    whoShouldPickThemSummary: "Schools, internal ops teams, and quick unbranded Workspace polls.",
    slug: "google-forms",
    researchedOn: "December 27, 2026",
    pricingSource: "https://www.google.com/forms/about/",
    logo: "/competitors/google-forms.svg",
    category: "Basic Workspace survey tool",
    price: "$0",
    freePlan: "Unlimited forms & responses",
    freePlanAnswer: "Yes. Google Forms is free for personal Google accounts and Workspace users.",
    model: "Free / bundled in Google Workspace",
    entryMonthly: 0,
    features: {
      pageBuilder: { level: "none", label: "Rigid Google header" },
      referrals: { level: "none", label: "Not supported" },
      email: { level: "none", label: "Form receipts only" },
      analytics: { level: "limited", label: "Basic pie charts" },
      customDomain: { level: "none", label: "Not supported" },
      api: { level: "paid", label: "Apps Script / Google API" },
    },
    summary:
      "Google Forms is unbeatable for free internal polls, and Google has been rolling out Gemini-powered response summaries, question suggestions, and Actionable Insights (Nov 2026). It still looks dated and limited for customer-facing SaaS waitlists, beta applications, or lead capture. Waitlyze gives startups custom typography, conversational flows, webhooks, and referral growth in minutes.",
    pricingStory:
      "Free with any Google account (or included in Google Workspace starting around $6/user/mo).",
    bestFor: "Internal team questionnaires and classroom quizzes inside Google Drive.",
    verdict:
      "Choose Waitlyze whenever respondents are customers, investors, applicants, or beta users.",
    chooseWaitlyze: [
      "Modern branded pages & conversational UX instead of Google purple/grey styling",
      "Lead scoring, branching endings, embeds, and viral referrals",
      "Custom domains, webhooks, and BYOE email broadcasts",
    ],
    chooseThem: [
      "Only internal employees or students will ever see the link",
      "Zero visual branding or embed control is needed",
    ],
    strengths: [
      "Completely free with native Google Sheets sync",
      "Familiar interface for internal ops",
      "Gemini response summaries and question suggestions rolling out (2026)",
    ],
    tradeoffs: [
      "No conversational mode, custom domains, or brand removal",
      "No waitlists, lead scoring, partial capture, or webhooks out of the box",
    ],
  },
  {
    name: "Youform",
    group: "forms",
    whereTheyWinToday:
      "If you solely need a lightweight free Typeform lookalike with unlimited basic responses and no waitlist, marketing email, or open-source developer stack, Youform is a quick standalone utility.",
    whoShouldPickThemSummary: "Creators wanting unlimited free Typeform-style standalone surveys.",
    slug: "youform",
    researchedOn: "December 27, 2026",
    pricingSource: "https://youform.com/",
    logo: "/competitors/youform.svg",
    category: "Typeform-style form builder",
    price: "$29/mo",
    freePlan: "Unlimited forms & responses",
    freePlanAnswer: "Yes. Youform allows unlimited forms and responses on its free tier.",
    model: "Free core; $29/mo Pro branding & domain unlock",
    entryMonthly: 29,
    features: {
      pageBuilder: { level: "included", label: "Conversational layout" },
      referrals: { level: "none", label: "Not built-in" },
      email: { level: "limited", label: "Basic notifications" },
      analytics: { level: "included", label: "Completion analytics" },
      customDomain: { level: "paid", label: "Pro · $29/mo" },
      api: { level: "limited", label: "Webhooks" },
    },
    summary:
      "Youform focuses cleanly on Typeform-style surveys and added Youform Pages (AI landing pages), video questions/answers (Nov 2026), and Claude/ChatGPT shortcuts (Dec 4, 2026). Waitlyze includes both conversational forms AND full referral waitlists, Form Insights, multi-step/landing modes, and BYOE broadcasts—with Pro at $15/mo flat.",
    pricingStory:
      "Free includes unlimited basic submissions for 1 user with Youform branding; Pro is $29/mo ($20/mo billed annually) and unlocks custom domains, branding removal, Stripe payments, and partial submissions. Business is $89/mo ($60/mo annual) with extra seats.",
    bestFor: "Standalone Typeform-style surveys when referrals and broadcasts are unneeded.",
    verdict:
      "Choose Waitlyze for half the Pro price ($15/mo vs $29/mo), open-source code, MCP tools, and waitlist referrals.",
    chooseWaitlyze: [
      `Waitlyze Pro costs ${WAITLYZE_PRICING.pro.monthly.formatted}/mo (${WAITLYZE_PRICING.pro.annual.formatted}/yr) vs Youform Pro ($29/mo)`,
      "Multi-step, landing page, classic, and conversational modes in one project",
      "Includes viral referrals, Resend broadcasts, and REST/MCP automation",
    ],
    chooseThem: ["You want an unlimited free tier purely for one-off surveys without upgrading"],
    strengths: [
      "Unlimited basic responses on Free",
      "Simple Typeform-inspired interface",
      "Youform Pages (AI landing pages), video questions, and Claude/ChatGPT shortcuts (2026)",
    ],
    tradeoffs: [
      "Pro is $29/mo ($20/mo billed annually) for custom domains and branding removal",
      "No waitlists, referral leaderboards, or email broadcasts",
      "Free is limited to one user with Youform branding",
    ],
  },
  {
    name: "Carrd",
    group: "forms",
    whereTheyWinToday:
      "If you want a $19/year minimalist portfolio or link-in-bio microsite using basic static forms forwarding to external CRMs, Carrd is tough to beat for pure static page affordability.",
    whoShouldPickThemSummary:
      "Indie makers building ultra-simple one-page personal or link-in-bio sites.",
    slug: "carrd",
    researchedOn: "December 27, 2026",
    pricingSource: "https://carrd.co/pro",
    logo: "/competitors/carrd.svg",
    category: "Simple one-page site builder",
    price: "$19/yr",
    freePlan: "3 sites (forms require Pro)",
    freePlanAnswer:
      "Yes for basic static sites; signup forms and custom domains require Pro ($19/yr).",
    model: "Annual static site builder tiers",
    entryMonthly: 2,
    features: {
      pageBuilder: { level: "included", label: "Static one-page layouts" },
      referrals: { level: "none", label: "Not supported" },
      email: { level: "none", label: "Requires external CRM" },
      analytics: { level: "limited", label: "Google Analytics ID only" },
      customDomain: { level: "paid", label: "Pro Standard · $19/yr" },
      api: { level: "none", label: "Static webhooks only" },
    },
    summary:
      "Carrd builds clean static one-pagers at $19/yr, yet leaves form storage, conditional logic, referrals, double opt-in, and response dashboards up to extra tools. Waitlyze runs the whole backend and builder together.",
    pricingStory:
      "Free covers 3 basic sites without custom domains or forms; Pro tiers cost $9–$49/yr for static sites + external form webhooks.",
    bestFor: "Simple personal portfolios linking out to external email or form services.",
    verdict:
      "Choose Waitlyze when you need stored responses, conditional logic, referrals, and insights without gluing three tools.",
    chooseWaitlyze: [
      "Built-in response database, CSV export, and Form Insights",
      "Conditional logic, NPS ratings, file uploads, and referral queues",
      "Verified double opt-in and cohort email broadcasts included",
    ],
    chooseThem: ["You only need a static resume or link-in-bio page"],
    strengths: ["Extremely low $19/yr price for static hosting", "Fast drag-and-drop card layout"],
    tradeoffs: [
      "No response database, conditional form logic, or NPS analytics",
      "Requires external ESP/CRM to capture and manage signups",
    ],
  },
  {
    name: "Mailchimp",
    group: "forms",
    whereTheyWinToday:
      "If you want an all-in-one legacy newsletter host, pre-built Shopify e-commerce email journeys, and hosted bulk SMTP without connecting your own Resend sender, Mailchimp's CRM handles high-volume email marketing natively.",
    whoShouldPickThemSummary:
      "E-commerce and newsletter businesses prioritizing legacy bulk email hosting over conversational forms or waitlists.",
    slug: "mailchimp",
    researchedOn: "December 27, 2026",
    pricingSource: "https://mailchimp.com/pricing/marketing/",
    logo: "/competitors/mailchimp.png",
    category: "Email marketing & CRM",
    price: "$13/mo",
    freePlan: "250 contacts, 500 sends/mo",
    freePlanAnswer: "Yes. Mailchimp Free includes up to 250 contacts and 500 monthly email sends.",
    model: "Contact-count tiered pricing",
    entryMonthly: 13,
    features: {
      pageBuilder: { level: "limited", label: "Basic opt-in embeds" },
      referrals: { level: "none", label: "Requires add-on tools" },
      email: { level: "included", label: "Full hosted ESP" },
      analytics: { level: "included", label: "Email & click stats" },
      customDomain: { level: "paid", label: "Standard+ tiers" },
      api: { level: "included", label: "Marketing API" },
    },
    summary:
      "Mailchimp is built around contact-tiered newsletter pricing that escalates steeply as lists pass 5,000–25,000 contacts, with basic opt-in boxes rather than conversational forms or referral waitlists. On November 19, 2026, Intuit agreed to sell Mailchimp to Bending Spoons for about $3.68B (expected to close in early 2027), adding ownership uncertainty on top of 2026 price and free-plan changes. Waitlyze stays flat at $15/mo.",
    pricingStory:
      "Free covers 250 contacts and 500 sends/mo. Essentials starts at $13/mo for 500 contacts and scales by contact band as the list grows. Mailchimp cut its free plan to 250 contacts in January 2026, and a 2026 price increase was reported in October 2026.",
    bestFor: "Shopify and content teams focused purely on hosted newsletter marketing.",
    verdict:
      "Choose Waitlyze when you need conversational intake forms, pre-launch viral waitlists, and flat pricing with BYO Resend.",
    chooseWaitlyze: [
      "Multi-step & conversational forms with 18 field types and logic rules",
      "Viral waitlists with verified queue jumps and point ledgers",
      "No escalating contact-band bills—flat $15/mo Pro with BYO Resend",
    ],
    chooseThem: ["You need native Shopify e-commerce journeys and hosted bulk SMTP"],
    strengths: [
      "Established newsletter editor and hosted SMTP relay",
      "Large e-commerce automation library",
    ],
    tradeoffs: [
      "Pricing climbs steeply as contact lists grow; a 2026 price increase was reported in October",
      "Free plan reduced to 250 contacts / 500 sends in January 2026",
      "Intuit agreed to sell Mailchimp to Bending Spoons in November 2026 (expected to close early 2027)",
      "Weak conversational form UX and no viral waitlist engine",
    ],
  },
];

export function getCompetitor(slug) {
  return competitors.find((competitor) => competitor.slug === slug);
}

export function getRelatedCompetitors(slug) {
  const current = getCompetitor(slug);
  const others = competitors.filter((competitor) => competitor.slug !== slug);
  if (!current) return others.slice(0, 6);
  const sameGroup = others.filter((c) => c.group === current.group);
  const crossGroup = others.filter((c) => c.group !== current.group);
  return [...sameGroup, ...crossGroup].slice(0, 6);
}

/** Twelve months at list price, so the difference in billing models is visible. */
export function getFirstYearCost(competitor) {
  return {
    waitlyzeAnnual: waitlyze.entryAnnual,
    waitlyzeMonthly: waitlyze.entryMonthly * 12,
    competitor: competitor.entryMonthly * 12,
  };
}

/**
 * Common two-tool matchups founders search before picking a platform.
 * Shared by the /compare page and its markdown rendering.
 */
export const pairwiseMatchups = [
  {
    pair: "GetWaitlist vs LaunchList",
    question: "How does GetWaitlist compare with LaunchList?",
    summary: `GetWaitlist ($15/mo, no free plan for new accounts) focuses on an embeddable signup widget with unlimited signups on its entry paid plan, while LaunchList ($9/mo, free up to 100 contacts) offers a hosted page builder, trust scoring, and contact-tiered pricing. Waitlyze gives you both a hosted page builder and a free plan with the first 500 responses visible each UTC calendar month, plus flat workspace pricing (${WAITLYZE_PRICING.pro.monthly.formatted}/mo or ${WAITLYZE_PRICING.pro.annual.formatted}/yr).`,
    links: [
      { label: "GetWaitlist alternative & pricing", href: "/alternatives/getwaitlist" },
      { label: "LaunchList alternative & pricing", href: "/alternatives/launchlist" },
    ],
  },
  {
    pair: "Viral Loops vs KickoffLabs",
    question: "What is the difference between Viral Loops and KickoffLabs?",
    summary: `Viral Loops ($49/mo, 14-day trial capped at 10 participants) is a multi-program referral suite priced by total participants, whereas KickoffLabs ($49/mo, free up to 50 new monthly leads) specializes in giveaways, sweepstakes, and A/B-tested contest pages priced by monthly lead volume. Waitlyze focuses specifically on product waitlists with verified referrals for ${WAITLYZE_PRICING.free.formatted} with the first 500 responses visible each UTC calendar month, and ${WAITLYZE_PRICING.pro.monthly.formatted}/mo flat on Pro.`,
    links: [
      { label: "Viral Loops alternative & pricing", href: "/alternatives/viral-loops" },
      { label: "KickoffLabs alternative & pricing", href: "/alternatives/kickofflabs" },
    ],
  },
  {
    pair: "Waitlister vs LaunchList",
    question: "Should I pick Waitlister or LaunchList for a pre-launch waitlist?",
    summary: `Waitlister ($19/mo, free for 100 subscribers) uses flat feature tiers and starts referrals on its $19/mo Launch plan, while LaunchList ($9/mo, free for 100 contacts) includes referrals on its free tier but raises prices as contact counts grow. Waitlyze includes verified referrals and API access on its free plan and keeps Pro at a flat ${WAITLYZE_PRICING.pro.monthly.formatted}/mo (${WAITLYZE_PRICING.pro.annual.formatted}/yr).`,
    links: [
      { label: "Waitlister alternative & pricing", href: "/alternatives/waitlister" },
      { label: "LaunchList alternative & pricing", href: "/alternatives/launchlist" },
    ],
  },
  {
    pair: "GetWaitlist vs Prefinery",
    question: "How does GetWaitlist compare with Prefinery?",
    summary:
      "GetWaitlist ($15/mo) is a lightweight widget with Basic API access included at $15/mo, while Prefinery ($49/mo, 14-day trial) is an enterprise referral campaign platform where API and webhooks start on the $249/mo Essentials plan. Waitlyze includes its server-side Signup API, hosted page builder, and embeddable widget on every plan, including Free.",
    links: [
      { label: "GetWaitlist alternative & pricing", href: "/alternatives/getwaitlist" },
      { label: "Prefinery alternative & pricing", href: "/alternatives/prefinery" },
    ],
  },
];

export function getCompetitorFaqs(competitor) {
  const cost = getFirstYearCost(competitor);
  const referrals = competitor.features.referrals;
  const referralCopy =
    referrals.level === "included"
      ? `${competitor.name} includes referrals on its free plan.`
      : referrals.level === "none"
        ? `${competitor.name} does not include native waitlist referrals.`
        : `${competitor.name} offers referrals on ${referrals.label}.`;

  return [
    [
      `Is Waitlyze cheaper than ${competitor.name}?`,
      cost.competitor === 0
        ? `Waitlyze Free is $0 forever for 1 waitlist + 3 forms (500 visible responses/month, unlimited collection). ${competitor.name} is ${competitor.price} (${competitor.model.toLowerCase()}), while Waitlyze Pro adds branded domains, logic, broadcasts, and referral growth for ${WAITLYZE_PRICING.pro.monthly.formatted}/mo or ${WAITLYZE_PRICING.pro.annual.formatted}/yr.`
        : `Waitlyze Pro is ${WAITLYZE_PRICING.pro.monthly.formatted} a month or ${WAITLYZE_PRICING.pro.annual.formatted} a year for the whole workspace, so twelve months costs ${WAITLYZE_PRICING.pro.annual.formatted} on annual billing. ${competitor.name}’s lowest paid tier is ${competitor.price} (${competitor.model.toLowerCase()}), or about $${cost.competitor} a year at its monthly rate. Waitlyze Free shows 500 responses per month and keeps collecting after that.`,
    ],
    [
      `Does ${competitor.name} have a free plan?`,
      `${competitor.freePlanAnswer} Waitlyze Free includes 1 waitlist, 3 forms, and 500 visible responses/month (with unlimited collection), no credit card required.`,
    ],
    [
      `Which is better for waitlists and referrals, Waitlyze or ${competitor.name}?`,
      `${referralCopy} Waitlyze includes conversational forms, waitlists, and verified referrals on every plan: referred signups earn credit only after confirming their email to keep queues fair.`,
    ],
    [
      `Can I move my audience from ${competitor.name} to Waitlyze?`,
      `Yes. Export your existing responses or subscribers from ${competitor.name} as a CSV, import email rows into Waitlyze, and publish your new hosted /w/ or /f/ page or embed.`,
    ],
    [
      `Is Waitlyze open source?`,
      "Yes. Waitlyze is developed in the open on GitHub, so you can read the code, inspect the API, and see how your audience data is stored.",
    ],
  ];
}
