export const USE_CASES = [
  {
    slug: "saas-beta-applications",
    eyebrow: "USE CASE · SAAS BETA",
    title: "SaaS Beta Applications with Conditional Routing",
    summary:
      "Qualify early-access applicants using conversational flows, score answers automatically, and invite top cohorts first via BYO Resend broadcasts.",
    templateId: "form-beta-application",
    kind: "FORM",
    recommendedMode: "Conversational (one question at a time)",
    bullets: [
      "Collect team size, role, use case, and optional LinkedIn/website URL cleanly",
      "Score qualified applicants with add_points rules and tag #high-intent leads",
      "Route enterprise leads to a booking link ending and indie users to a referral queue",
    ],
    relatedLinks: [
      { label: "Beta Application template", href: "/templates/form-beta-application" },
      { label: "Choose 25 beta testers from 200 signups", href: "/blog/choose-beta-testers" },
      { label: "Beta application question picker", href: "/tools/beta-application-questions" },
      { label: "Open startup waitlist use case", href: "/use-cases/startup-waitlists" },
    ],
    decisionGuide: {
      heading: "Open signup vs selective beta application",
      intro:
        "Choose selective applications when onboarding capacity is limited or you need a specific user profile before opening self-serve access.",
      options: [
        {
          label: "Use selective applications when",
          detail:
            "You can onboard 20–50 teams per wave, need to verify workflow fit or stack requirements, or want to collect structured first-session feedback.",
        },
        {
          label: "Use an open waitlist instead when",
          detail:
            "Your goal is measuring broad demand before building, rewarding word-of-mouth referrals, and keeping signup friction to a single email field.",
        },
      ],
    },
  },
  {
    slug: "startup-waitlists",
    eyebrow: "USE CASE · PRE-LAUNCH",
    title: "Viral Startup Waitlists with Verified Referrals",
    summary:
      "Validate demand before shipping with a hosted launch page, double opt-in verification, queue positions, and anti-fraud referral rewards.",
    templateId: "saas",
    kind: "WAITLIST",
    recommendedMode: "Landing page + inline waitlist form",
    bullets: [
      "Launch on waitlyze.com/w/your-product or connect a custom domain on Pro",
      "Verified email double opt-in keeps bots and disposable addresses out",
      "Track channel K-factor and conversion rates live from first visitor to launch wave",
    ],
    relatedLinks: [
      { label: "Waitlist software guide", href: "/docs/waitlists" },
      { label: "Viral growth calculator", href: "/tools/viral-coefficient-calculator" },
      { label: "SaaS beta application use case", href: "/use-cases/saas-beta-applications" },
      { label: "Waitlist email templates", href: "/blog/waitlist-email-templates" },
    ],
    decisionGuide: {
      heading: "Open waitlist vs selective beta application",
      intro:
        "Most SaaS launches start with an open waitlist to validate demand, then add a short application form once they are ready to invite their first active cohort.",
      options: [
        {
          label: "Start with an open waitlist when",
          detail:
            "You want maximum signup volume from a landing page, verified referral sharing, and a simple queue before your product is ready for daily use.",
        },
        {
          label: "Switch to a selective application when",
          detail:
            "You need to screen applicants by role, current workflow, or willingness to complete a first-week onboarding call.",
        },
      ],
    },
  },
  {
    slug: "lead-qualification",
    eyebrow: "USE CASE · SALES & B2B",
    title: "Multi-Step Lead Qualification & Instant Scoring",
    summary:
      "Replace generic contact forms with multi-step buyer intake that scores budgets, captures UTM attribution, and triggers Slack/Composio alerts.",
    templateId: "form-lead-qualification",
    kind: "FORM",
    recommendedMode: "Multi-step wizard + hidden UTM fields",
    bullets: [
      "Forward utm_campaign and referrer query parameters silently via hidden fields",
      "Automatically disqualify out-of-scope budgets cleanly without cluttering sales queues",
      "Include rich field answers and qualification score inside Slack & webhook alerts",
    ],
    relatedLinks: [
      { label: "Lead Qualification template", href: "/templates/form-lead-qualification" },
      { label: "Form conversion grader", href: "/tools/form-conversion-grader" },
    ],
  },
  {
    slug: "customer-nps-feedback",
    eyebrow: "USE CASE · PRODUCT FEEDBACK",
    title: "Customer NPS Surveys & Built-in Insights",
    summary:
      "Measure Net Promoter Score (0–10), follow up conditionally with Detractors, and review Promoter/Passive/Detractor distributions automatically.",
    templateId: "form-nps-feedback",
    kind: "FORM",
    recommendedMode: "Conversational or Floating FAB widget",
    bullets: [
      "Show optional feedback prompt conditionally when respondents score 0–6",
      "View live NPS calculation, rating histograms, and searchable open text in Insights",
      "Embed silently as a popup trigger after scroll or time delay on your web app",
    ],
    relatedLinks: [
      { label: "NPS Feedback template", href: "/templates/form-nps-feedback" },
      { label: "NPS calculator", href: "/tools/nps-calculator" },
      { label: "Interpret a small survey sample", href: "/blog/product-market-fit-survey-results" },
    ],
  },
  {
    slug: "event-registration",
    eyebrow: "USE CASE · EVENTS & DEMO DAYS",
    title: "Event Registration with Capacity Caps & Waitlist Overflow",
    summary:
      "Accept RSVPs up to your venue or Zoom capacity limit, then automatically flip submissions into waitlist overflow mode once seats fill.",
    templateId: "form-event-registration",
    kind: "FORM",
    recommendedMode: "Classic or Multi-step with Lifecycle cap",
    bullets: [
      "Set maxSubmissions and scheduled open/close windows in the Form Builder",
      "Send automatic confirmation receipts via your connected Resend sender",
      "Promote overflow waitlisted attendees easily via CSV export or broadcasts",
    ],
    relatedLinks: [
      { label: "Event Registration template", href: "/templates/form-event-registration" },
      { label: "Pricing & response caps", href: "/pricing" },
    ],
  },
  {
    slug: "job-applications",
    eyebrow: "USE CASE · HIRING",
    title: "Role Applications with Resume File Uploads",
    summary:
      "Collect candidate resumes, portfolios, and screening answers securely into Cloudflare R2 with 10 MB Free / 50 MB Pro upload limits.",
    templateId: "form-job-application",
    kind: "FORM",
    recommendedMode: "Multi-step wizard with R2 uploads",
    bullets: [
      "Enforces safe MIME allowlists (PDF, DOCX, images, TXT, CSV, ZIP)",
      "View downloadable attachments directly inside each candidate's Response drawer",
      "Score must-have criteria cleanly and export applicant CSVs in seconds",
    ],
    relatedLinks: [
      { label: "Job Application template", href: "/templates/form-job-application" },
      { label: "Privacy policy", href: "/privacy" },
    ],
  },
  {
    slug: "agency-client-intake",
    eyebrow: "USE CASE · AGENCIES",
    title: "Branded Agency Client Onboarding & Partial Drafts",
    summary:
      "Collect client brand assets, credentials links, and project briefs on custom domains—saving partial progress automatically on Pro.",
    templateId: "form-contact",
    kind: "FORM",
    recommendedMode: "Multi-step on custom domain",
    bullets: [
      "Unlimited workspaces let agencies isolate each client brand cleanly on Pro",
      "Custom domains and Waitlyze branding removal included flat in $15/mo Pro",
      "Capture large client brief attachments up to 50 MB per file upload field",
    ],
    relatedLinks: [
      { label: "Contact & Intake template", href: "/templates/form-contact" },
      { label: "Compare vs Typeform", href: "/alternatives/typeform" },
    ],
  },
  {
    slug: "newsletter-onboarding",
    eyebrow: "USE CASE · MEDIA & CREATORS",
    title: "Verified Newsletter Signups & Topic Segmentation",
    summary:
      "Capture reader emails with double opt-in verification, multi-select interest tags, and instant exports or webhook pushes to your stack.",
    templateId: "creator",
    kind: "WAITLIST",
    recommendedMode: "Inline embed or Wrap Existing HTML Form",
    bullets: [
      "Drop inline embeds onto static blogs or wrap existing <form> tags cleanly",
      "Tag readers by chosen topics via conditional logic rules",
      "Keep deliverability clean with verified double opt-in and suppression management",
    ],
    relatedLinks: [
      { label: "Creator Waitlist template", href: "/templates/creator" },
      { label: "Embed options & AnyForm", href: "/docs/embed" },
    ],
  },
];

export function getUseCaseBySlug(slug) {
  return USE_CASES.find((item) => item.slug === slug) || null;
}
