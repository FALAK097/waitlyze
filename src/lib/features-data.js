export const FEATURES_LIST = [
  {
    slug: "conversational-forms",
    eyebrow: "FORMS · PRESENTATION",
    title: "Conversational One-Question-at-a-Time Forms",
    summary:
      "Present questions individually with keyboard shortcuts (Enter to advance, 1–9 for options), optional welcome screen, smooth progress bar, and automatic step advance.",
    highlights: [
      "Switch existing classic forms into conversational or multi-step layouts without losing responses",
      "Works natively on hosted /f/slug pages, popup modals, drawers, and custom domains",
      "Auto-focuses inputs cleanly with Enter/Shift+Enter keyboard accessibility",
    ],
    relatedDoc: "/docs/forms",
    relatedTool: "/tools/form-conversion-grader",
  },
  {
    slug: "conditional-logic",
    eyebrow: "FORMS · LOGIC",
    title: "Conditional Show/Hide Logic & Branching",
    summary:
      "Show or hide follow-up questions, disqualify irrelevant entries, apply tags, and route respondents to tailored ending screens based on answers or hidden URL parameters.",
    highlights: [
      "Supports equals, not_equals, contains, gte, lte, is_checked, and is_not_empty operators",
      "Evaluated both live in the browser UI and authoritatively on the server during submission",
      "Up to 50 rules per form with inline validation inside the visual Form Builder",
    ],
    relatedDoc: "/docs/forms",
    relatedTool: "/templates",
  },
  {
    slug: "file-uploads",
    eyebrow: "FORMS · ATTACHMENTS",
    title: "Direct Cloudflare R2 File Uploads",
    summary:
      "Accept resumes, pitch decks, screenshots, and archives securely into R2 object storage with MIME allowlisting and zero active script exposure.",
    highlights: [
      "10 MB max per file on Free and up to 50 MB per file on Pro",
      "Blocks active web payloads like text/html and image/svg+xml automatically",
      "Direct download cards in the Responses drawer and signed URLs in CSV exports",
    ],
    relatedDoc: "/docs/forms",
    relatedTool: "/pricing",
  },
  {
    slug: "partial-submissions",
    eyebrow: "FORMS · CONVERSION",
    title: "Partial Submission & Draft Recovery",
    summary:
      "Save respondent progress in localStorage and sync partial draft entries asynchronously on Pro before the final submit click.",
    highlights: [
      "Promotes the partial row in-place to COMPLETED or QUALIFIED on final submit with zero duplicate rows",
      "Visible inside the Responses filter ('Partial drafts') and Form Insights completion funnel",
      "Helps teams diagnose exact drop-off points in longer applications",
    ],
    relatedDoc: "/docs/forms",
    relatedTool: "/tools/form-conversion-grader",
  },
  {
    slug: "referral-waitlists",
    eyebrow: "WAITLISTS · GROWTH",
    title: "Viral Referral Waitlists & Queue Leaderboards",
    summary:
      "Turn early adopters into advocates with unique referral URLs, point ledgers, milestone reward tiers, and masked public leaderboards.",
    highlights: [
      "Supports points per verified signup, per referral, social follow actions, and custom API events",
      "IP-velocity throttling and manual fraud review keep incentives fair",
      "Instant confirmation screen with copyable share link and social channels",
    ],
    relatedDoc: "/docs/referrals",
    relatedTool: "/tools/viral-coefficient-calculator",
  },
  {
    slug: "double-opt-in",
    eyebrow: "TRUST · DELIVERABILITY",
    title: "Double Opt-In Email Verification",
    summary:
      "Verify subscribers before counting referral rewards or marketing sends—keeping lists clean for launch day without hurting anonymous form flexibility.",
    highlights: [
      "Enabled by default for Waitlists; flexibly optional for Forms",
      "One-click confirmation link plus failed-delivery retry in the dashboard",
      "Blocks disposable email domains and restricts custom allowed/blocked domains",
    ],
    relatedDoc: "/docs/signup-flow",
    relatedTool: "/tools/email-deliverability-checker",
  },
  {
    slug: "webhooks-and-integrations",
    eyebrow: "AUTOMATION · ECOSYSTEM",
    title: "Signed Webhooks, Composio Apps & Slack/Discord",
    summary:
      "Stream real-time submissions, referrals, and form qualification events to Slack, Discord, Google Sheets, HubSpot, Notion, or your own HTTPS endpoints.",
    highlights: [
      "HMAC-signed webhooks with delivery logs, retries, and secret rotation",
      "One-click OAuth app connections via Settings -> Integrations",
      "Rich form answers, tags, and score included directly in Slack/Discord alerts",
    ],
    relatedDoc: "/docs/integrations/overview",
    relatedTool: "/features",
  },
  {
    slug: "custom-domains",
    eyebrow: "BRANDING · PRO",
    title: "Custom Domains & Branding Removal",
    summary:
      "Serve hosted waitlists and standalone conversational forms on your own domain (e.g. waitlist.yourapp.com or forms.yourapp.com) with automatic TLS.",
    highlights: [
      "Hosted fallback on waitlyze.com/w/slug and waitlyze.com/f/slug stays active",
      "Strip Waitlyze footer badges cleanly across embedded and standalone pages on Pro",
      "Custom favicons, fonts, radii, and OpenGraph social cards per project",
    ],
    relatedDoc: "/docs/publishing",
    relatedTool: "/pricing",
  },
  {
    slug: "embeddable-forms",
    eyebrow: "EMBED · ANYWHERE",
    title: "5 Embed Modes & Existing HTML AnyForm Capture",
    summary:
      "Drop waitlists or conversational forms anywhere with Inline, Popup Modal, Side Drawer, Floating Button (FAB), or wrap your existing HTML <form>.",
    highlights: [
      "Supports delay, scroll percentage, and exit-intent behavioral triggers once per session",
      "Forwards data-prefill-* attributes and UTM parameters automatically",
      "Zero external framework runtime required—one lightweight deferred script",
    ],
    relatedDoc: "/docs/embed",
    relatedTool: "/tools/waitlist-embed-generator",
  },
  {
    slug: "form-analytics",
    eyebrow: "INSIGHTS · ANALYTICS",
    title: "Form Insights, NPS Scores & Completion Funnels",
    summary:
      "Measure views, started drafts, completions, Net Promoter Score segments, choice distributions, rating histograms, and open-text search.",
    highlights: [
      "Zero extra analytics setup—Form Insights activates on every project with custom questions",
      "Calculates Promoters (9–10), Passives (7–8), and Detractors (0–6) automatically",
      "Pairs cleanly with UTM channel, device, and country acquisition charts",
    ],
    relatedDoc: "/docs/analytics",
    relatedTool: "/tools/nps-calculator",
  },
  {
    slug: "lead-scoring",
    eyebrow: "QUALIFICATION · ROUTING",
    title: "Automated Lead Scoring, Tagging & Disqualification",
    summary:
      "Score leads automatically using conditional rules, apply segmented tags like #enterprise or #vip, and filter high-intent applicants instantly.",
    highlights: [
      "Supports positive or negative point deltas integrated with Waitlyze's point ledger",
      "Filter Responses table by Qualified, Disqualified, or Partial state",
      "Export qualification_score and tags columns straight to CSV or webhooks",
    ],
    relatedDoc: "/docs/forms",
    relatedTool: "/templates",
  },
  {
    slug: "respondent-receipts",
    eyebrow: "EMAIL · RECEIPTS",
    title: "Automated Respondent Summary Receipts",
    summary:
      "Send respondents an instant email copy of their submitted answers, score, and confirmation via your verified Resend sender.",
    highlights: [
      "Per-form toggle cleanly controlled in the Form Builder inspector",
      "Triggered reliably through Waitlyze's durable transactional email outbox",
      "Includes formatted question-and-answer summary with XSS-safe escaping",
    ],
    relatedDoc: "/docs/email",
    relatedTool: "/docs/forms",
  },
  {
    slug: "api-and-mcp",
    eyebrow: "DEVELOPERS · AI",
    title: "OpenAPI REST v1, CLI & 70-Tool MCP Server",
    summary:
      "Automate form creation, waitlist publishing, analytics, insights, broadcasts, and responses cleanly from your code or AI agents.",
    highlights: [
      "Scoped wl2_ API keys plus OAuth 2.0 discovery for Claude, Cursor, and Codex",
      "Full OpenAPI 3.1 schema served live at /openapi.json",
      "Dedicated waitlyze_create_form and waitlyze_get_form_insights MCP tools",
    ],
    relatedDoc: "/docs/api/reference",
    relatedTool: "/docs/api/mcp",
  },
  {
    slug: "email-broadcasts",
    eyebrow: "ENGAGEMENT · BYOE",
    title: "Cohort Broadcasts & Milestone Automations",
    summary:
      "Send segmented release waves, welcome sequences, and referral reminders using your own verified Resend domain—without double-paying per subscriber.",
    highlights: [
      "Consent-gated sends strictly honor marketing opt-in preferences",
      "Included on both Free and Pro workspaces with your connected Resend key",
      "Live delivery, open, and failed-send logs inside each project",
    ],
    relatedDoc: "/docs/broadcasts",
    relatedTool: "/tools/waitlist-email-generator",
  },
];

export function getFeatureBySlug(slug) {
  return FEATURES_LIST.find((item) => item.slug === slug) || null;
}
