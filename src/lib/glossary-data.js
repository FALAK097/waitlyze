export const GLOSSARY_TERMS = [
  {
    slug: "conversational-form",
    term: "Conversational Form",
    shortDefinition:
      "A progressive form layout that shows one question at a time with keyboard navigation (Enter to advance, 1–9 shortcuts) rather than a long vertical grid of fields.",
    details:
      "Conversational forms reduce visual overwhelm on mobile and desktop by breaking intake flows, onboarding questionnaires, and surveys into single focused prompts.",
    howWaitlyzeHelps:
      "Waitlyze supports switching any form between Conversational, Multi-step, Classic, and Landing modes without rebuilding questions.",
    relatedHref: "/form-builder",
  },
  {
    slug: "conditional-logic",
    term: "Conditional Logic",
    shortDefinition:
      "If/then branching rules that dynamically show or hide follow-up questions, add lead scores, apply tags, or route respondents to tailored ending screens.",
    details:
      "By skipping irrelevant questions, conditional logic keeps forms concise while capturing richer detail from high-intent respondents.",
    howWaitlyzeHelps:
      "Waitlyze evaluates up to 50 conditional rules per project live in the browser UI and authoritatively on the server during submission.",
    relatedHref: "/features/conditional-logic",
  },
  {
    slug: "partial-submission",
    term: "Partial Submission",
    shortDefinition:
      "Automatic saving of answers while a respondent progresses through a form, before clicking the final Submit button.",
    details:
      "Capturing partial progress gives teams visibility into question drop-off and preserves entered leads even when sessions end early.",
    howWaitlyzeHelps:
      "Waitlyze Pro saves debounced partial drafts via /api/v1/sign_up/partial and promotes them seamlessly in-place upon completion.",
    relatedHref: "/features/partial-submissions",
  },
  {
    slug: "net-promoter-score",
    term: "Net Promoter Score (NPS)",
    shortDefinition:
      "A standardized customer loyalty metric computed from a 0–10 recommendation question as (% Promoters scored 9–10 minus % Detractors scored 0–6).",
    details:
      "Passives (7–8) count toward total response sample N without adding to or subtracting from the net percentage.",
    howWaitlyzeHelps:
      "Waitlyze includes a native 0–10 NPS field type, automatic Form Insights segmentation, and a free public NPS calculator with 95% confidence bounds.",
    relatedHref: "/tools/nps-calculator",
  },
  {
    slug: "double-opt-in",
    term: "Double Opt-In",
    shortDefinition:
      "A two-step subscription confirmation workflow requiring visitors to click a verification link sent to their inbox before their entry or referral counts.",
    details:
      "Double opt-in protects launch sender reputation, prevents typos, and ensures referral leaderboards only reward verified human addresses.",
    howWaitlyzeHelps:
      "Waitlists enable double opt-in by default; standalone Forms can toggle verification off or operate anonymously.",
    relatedHref: "/features/double-opt-in",
  },
  {
    slug: "referral-waitlist",
    term: "Referral Waitlist",
    shortDefinition:
      "A pre-launch signup queue that assigns each verified subscriber a unique share link to earn points, milestone rewards, or higher queue priority.",
    details:
      "Paired with clear sharing prompts, referral waitlists amplify organic word-of-mouth before opening general access.",
    howWaitlyzeHelps:
      "Waitlyze provides hosted waitlist pages, verified referral ledgers, fraud review queues, and position progression.",
    relatedHref: "/waitlist-software",
  },
  {
    slug: "hidden-fields",
    term: "Hidden Fields",
    shortDefinition:
      "Invisible form metadata parameters populated from URL query tags (such as utm_source or account IDs) rather than visible visitor inputs.",
    details:
      "Hidden fields carry attribution context silently through embeds and links so marketing teams can segment respondents without adding friction.",
    howWaitlyzeHelps:
      "Configure up to 20 hidden URL parameters per project; they capture automatically on submit, show in the profile drawer, and pass to logic rules.",
    relatedHref: "/docs/forms",
  },
  {
    slug: "lead-qualification-score",
    term: "Lead Qualification Score",
    shortDefinition:
      "A numeric total computed from respondent answers (such as team size, timeline, or budget) to prioritize follow-ups and cohort invites.",
    details:
      "Rule-based scoring removes manual spreadsheet triage by labeling qualified buyers immediately when they submit.",
    howWaitlyzeHelps:
      "Waitlyze awards qualificationScore points via conditional add_points rules and supports instant filtering for Qualified and Disqualified rows.",
    relatedHref: "/features/lead-scoring",
  },
  {
    slug: "webhook",
    term: "Webhook",
    shortDefinition:
      "An automated HTTPS POST callback sent by a server when an event occurs (such as a completed form submission, verified signup, or referral milestone).",
    details:
      "Unlike polling APIs, webhooks push structured payloads within seconds so downstream CRMs, Slack channels, or databases react in real time.",
    howWaitlyzeHelps:
      "Waitlyze signs every webhook delivery with HMAC signatures, tracks delivery logs, and lets owners retry or rotate secrets anytime.",
    relatedHref: "/features/webhooks-and-integrations",
  },
  {
    slug: "form-abandonment",
    term: "Form Abandonment",
    shortDefinition:
      "The share of visitors who start answering a form or survey but leave before submitting the final screen.",
    details:
      "Excessive fields, unexpected phone/credit-card gates, or dense mobile layouts are the most common causes of abandonment.",
    howWaitlyzeHelps:
      "Compare Views vs. Started vs. Completed in Form Insights and switch dense forms into conversational or multi-step layouts.",
    relatedHref: "/tools/form-conversion-grader",
  },
  {
    slug: "response-cap",
    term: "Response Cap",
    shortDefinition:
      "A hard monthly submission cutoff used by metered form SaaS plans—or an intentional capacity limit set by event organizers.",
    details:
      "Many SaaS form tools lock active customer links when free caps like 10–100 responses run out mid-launch.",
    howWaitlyzeHelps:
      "Waitlyze never shuts off live projects on Free (showing 500/month while storing all overflow safely) and offers optional organizer maxSubmissions caps with waitlist overflow.",
    relatedHref: "/pricing",
  },
  {
    slug: "gdpr-consent",
    term: "GDPR Consent",
    shortDefinition:
      "Explicit, un-prechecked, and unambiguous permission collected before sending marketing emails or processing optional personal data under EU privacy law.",
    details:
      "Waitlyze separates transactional verification/receipt emails from opt-in marketing broadcasts cleanly via explicit marketingConsent storage.",
    howWaitlyzeHelps:
      "Enable required consent checkboxes with customizable policy links, suppressions, and clear Data Processing documentation.",
    relatedHref: "/dpa",
  },
  {
    slug: "custom-domain",
    term: "Custom Domain",
    shortDefinition:
      "Serving hosted waitlists or standalone forms from your own domain name (e.g. join.yourapp.com) rather than a third-party platform subdomain.",
    details:
      "Custom domains preserve brand trust, prevent domain mismatch skepticism on signup links, and keep cookies scoped cleanly.",
    howWaitlyzeHelps:
      "Waitlyze Pro includes custom domain connection with automatic HTTPS alongside your fallback hosted link.",
    relatedHref: "/features/custom-domains",
  },
  {
    slug: "embedded-form",
    term: "Embedded Form",
    shortDefinition:
      "A form or waitlist rendered directly inside an existing website page via inline iframe, popup modal, slide-out drawer, floating action button, or wrapped native <form>.",
    details:
      "Modern embeds communicate container height via postMessage to prevent double scrollbars and forward UTM parameters from the host page.",
    howWaitlyzeHelps:
      "Waitlyze's embed script supports inline, modal, drawer, FAB, session-gated triggers (delay/scroll/exit), data-prefill-*, and wrapForm.",
    relatedHref: "/features/embeddable-forms",
  },
  {
    slug: "viral-coefficient",
    term: "Viral Coefficient (K-Factor)",
    shortDefinition:
      "The average number of new confirmed subscribers generated by each existing subscriber (share rate * clicks per sharer * referred conversion * verification rate).",
    details:
      "Even modest K-factors between 0.25 and 0.6 meaningfully reduce paid customer acquisition costs across pre-launch waitlists.",
    howWaitlyzeHelps:
      "Model compounding K-factor trajectories before launch with our free calculator and measure actual viral lift in Waitlyze Analytics.",
    relatedHref: "/tools/viral-coefficient-calculator",
  },
];

export function getGlossaryTerm(slug) {
  return GLOSSARY_TERMS.find((item) => item.slug === slug) || null;
}
