/**
 * Waitlyze Product Tour chapters & slides.
 *
 * One cohesive 7-chapter walkthrough following the natural product lifecycle
 * across both Waitlists and Forms:
 *   1. Projects         — unified workspace home
 *   2. Build            — waitlist landing pages + adaptive forms & logic
 *   3. Publish & grow   — after-signup referral loop & form endings + sharing/embeds
 *   4. Audience         — waitlist signups & referral review + form responses
 *   5. Emails           — waitlist broadcasts & 5 automated lifecycle recipes
 *   6. Measure          — waitlist analytics & K-factor + form insights & drop-off
 *   7. Connect & team   — integrations & webhooks + team roles, billing & API/MCP
 *
 * Every slide renders a real v1.5 Waitlyze product screenshot captured from the
 * "Nova Studio" demonstration workspace (`public/images/onboarding/*.webp`).
 */

export const TOUR_CHAPTERS = [
  {
    id: "projects",
    name: "Projects",
    slides: [
      {
        id: "projects",
        tabLabel: "Workspace home",
        scope: "Waitlists & Forms",
        image: "/images/onboarding/01-projects.webp",
        alt: "Waitlyze Projects table listing waitlists and forms with visitors, responses, and conversion rates",
        lead: "One workspace.",
        title: "Every waitlist and form in one place.",
        body: "Manage launch waitlists, surveys, and intake forms from a single table—compare visitors, responses, and conversion without switching tools.",
        points: [
          "Filter projects by Draft, Published, or Paused",
          "Start blank, pick a template, or import from 6 form apps",
          "Free includes 1 waitlist, 3 forms, and 500 visible responses/month",
        ],
      },
    ],
  },
  {
    id: "build",
    name: "Build",
    slides: [
      {
        id: "waitlist-builder",
        tabLabel: "Waitlist pages",
        scope: "Waitlists",
        image: "/images/onboarding/02-waitlist-builder.webp",
        alt: "Waitlyze Waitlist Builder showing block outline, live launch page preview, and properties inspector",
        lead: "Launch pages.",
        title: "Shape your waitlist without touching code.",
        body: "Arrange Hero, Benefits, Media, and FAQ blocks on the left, preview desktop and mobile in the center, and tune copy and branding on the right.",
        points: [
          "Drag-and-drop sections with ready-made launch templates",
          "Private autosaved drafts with full undo and redo",
          "Custom signup fields, fonts, and brand styling",
        ],
      },
      {
        id: "form-builder",
        tabLabel: "Forms & logic",
        scope: "Forms",
        image: "/images/onboarding/03-form-builder.webp",
        alt: "Waitlyze Form Builder showing question outline, conversational question editor, and Form, Logic, and Design settings",
        lead: "Adaptive forms.",
        title: "Ask the right questions at the right moment.",
        body: "Combine 18 field types across Classic, Multi-step, or Conversational layouts, then add conditional rules, scoring, and tags so people only see what applies.",
        points: [
          "Conditional show/hide logic, lead scoring, and custom endings",
          "Hidden URL fields to capture UTM and campaign parameters",
          "Private file uploads and saved unfinished drafts on Pro",
        ],
      },
    ],
  },
  {
    id: "publish",
    name: "Publish & grow",
    slides: [
      {
        id: "after-submit",
        tabLabel: "After signup & endings",
        scope: "Waitlists & Forms",
        image: "/images/onboarding/04-after-signup.webp",
        alt: "Waitlyze After signup confirmation editor displaying live queue position, referral points, and personal share link",
        lead: "After submit.",
        title: "Turn every submission into momentum.",
        body: "Waitlists show live queue position, points, and a personal referral link right after signup; forms route respondents to custom endings, booking links, or redirects.",
        points: [
          "Preview Confirmed, Pending email, and Returning states",
          "Personal ?r= referral links and social sharing built in",
          "Branching form endings and qualification redirects",
        ],
      },
      {
        id: "publish-share",
        tabLabel: "Share & embed",
        scope: "Waitlists & Forms",
        image: "/images/onboarding/05-publish-share.webp",
        alt: "Waitlyze Share panel with Publish checklist, Hosted page, Website embed modes, API, Custom domain, and SEO settings",
        lead: "Publish & share.",
        title: "Publish once, share anywhere.",
        body: "Run the publish checklist before going live—draft edits stay private until you publish again. Share a hosted link, drop in a widget, or connect your own domain.",
        points: [
          "Inline, popup modal, side drawer, floating button, and HTML embeds",
          "Automatic UTM and referral parameter forwarding",
          "Custom domains with SSL, SEO/Open Graph tags, and REST API",
        ],
      },
    ],
  },
  {
    id: "audience",
    name: "Audience",
    slides: [
      {
        id: "waitlist-signups",
        tabLabel: "Waitlist signups",
        scope: "Waitlists",
        image: "/images/onboarding/06-waitlist-signups.webp",
        alt: "Waitlyze Waitlist Signups table with subscriber locations, traffic sources, queue positions, points, and Referral review tab",
        lead: "Signups & referrals.",
        title: "Inspect every subscriber and referral.",
        body: "Review queue rank, points, verification status, country, and traffic source for everyone on your list—and audit flagged referrals before awarding rewards.",
        points: [
          "Approve or exclude flagged signups in Referral review",
          "Search, filter by status, and bulk CSV import or export",
          "Signups keep collecting even past Free's monthly view limit",
        ],
      },
      {
        id: "form-responses",
        tabLabel: "Form responses",
        scope: "Forms",
        image: "/images/onboarding/07-form-responses.webp",
        alt: "Waitlyze Form Responses table displaying respondent answers, scores, completion states, and filter controls",
        lead: "Form responses.",
        title: "Filter, review, and export every answer.",
        body: "Search submissions across custom questions, save filtered views, track partial drafts, review applications, and open private uploads securely in the app.",
        points: [
          "Saved filter views and customizable answer columns",
          "Completed and in-progress partial draft tracking",
          "One-click CSV export of the exact filtered rows",
        ],
      },
    ],
  },
  {
    id: "emails",
    name: "Emails",
    slides: [
      {
        id: "waitlist-emails",
        tabLabel: "Broadcasts & automations",
        scope: "Waitlists",
        image: "/images/onboarding/08-waitlist-emails.webp",
        alt: "Waitlyze Waitlist Emails Automations workspace showing five lifecycle recipes, timing controls, and personalization tokens",
        lead: "Lifecycle email.",
        title: "Broadcast updates and automate milestones.",
        body: "Send cohort announcements with the visual or HTML editor, and run five event-driven automation recipes from your own Resend sender as subscribers verify and refer.",
        points: [
          "5 built-in recipes: Welcome, Reminder, Milestone, Follow-up, Countdown",
          "Dynamic variables like {{position}}, {{points}}, and {{referral_link}}",
          "Consent-checked sending across Templates, Broadcasts, and Logs",
        ],
      },
    ],
  },
  {
    id: "measure",
    name: "Measure",
    slides: [
      {
        id: "waitlist-analytics",
        tabLabel: "Waitlist analytics",
        scope: "Waitlists",
        image: "/images/onboarding/09-waitlist-analytics.webp",
        alt: "Waitlyze Waitlist Analytics showing visitors, signups, conversion rate, viral K-factor, points awarded, and 30-day activity chart",
        lead: "Waitlist analytics.",
        title: "Measure conversion and viral K-factor.",
        body: "Compare conversion and verification rates against launch medians, monitor referral share and K-factor, and see which channels, UTMs, and countries drive growth.",
        points: [
          "Visitors, signups, conversion, verification, referrals, and K-factor",
          "Benchmark comparison badges and 30-day activity trends",
          "Funnel, referrer, UTM, geography, and device breakdowns",
        ],
      },
      {
        id: "form-insights",
        tabLabel: "Form insights",
        scope: "Forms",
        image: "/images/onboarding/10-form-insights.webp",
        alt: "Waitlyze Form Insights showing visitors, form starts, completion rate, response activity chart, and per-step completion table",
        lead: "Form insights.",
        title: "See answer breakdowns and where people stop.",
        body: "Track form starts, completions, and partial drafts alongside per-question drop-off, NPS and rating distributions, and lead qualification tags.",
        points: [
          "Step-by-step completion and exit rates by published version",
          "NPS, rating, and choice distributions built right in",
          "Qualification and tag summaries linked directly to responses",
        ],
      },
    ],
  },
  {
    id: "workspace",
    name: "Connect & team",
    slides: [
      {
        id: "integrations",
        tabLabel: "Integrations & webhooks",
        scope: "Workspace",
        image: "/images/onboarding/11-integrations.webp",
        alt: "Waitlyze Settings Integrations catalog displaying Webhooks, Resend, Google Sheets, Notion, Airtable, Slack, HubSpot, and form importers",
        lead: "Integrations.",
        title: "Send signups and answers where work happens.",
        body: "Connect Google Sheets, Notion, Airtable, Slack, HubSpot, Resend, or HMAC-signed webhooks once per workspace, and import existing forms from 6 apps.",
        points: [
          "Reusable workspace connections across every waitlist and form",
          "Import from Google Forms, Typeform, Tally, Jotform, Fillout, or Youform",
          "HMAC-SHA256 signed HTTPS webhooks with delivery retries",
        ],
      },
      {
        id: "workspace",
        tabLabel: "Team, billing & API",
        scope: "Workspace",
        image: "/images/onboarding/12-workspace.webp",
        alt: "Waitlyze Workspace Settings showing Members, roles, Invite button, and sidebar navigation for Billing, Integrations, API keys, and Audit",
        lead: "Team & API.",
        title: "Collaborate with roles, billing, and scoped keys.",
        body: "Invite teammates as Owners, Admins, or Members, manage one plan for the whole workspace, review the Audit log, and automate with REST API, CLI, or MCP.",
        points: [
          "Owner, admin, and member roles with fine-grained permissions",
          "Scoped project or workspace API keys plus CLI and MCP support",
          "Audit log for team, billing, and API key changes",
        ],
      },
    ],
  },
];

export const TOUR_SLIDES = TOUR_CHAPTERS.flatMap((chapter, ci) =>
  chapter.slides.map((slide, si) => ({ ...slide, chapter, ci, si })),
);

export const TOUR_IMAGES = TOUR_SLIDES.map((slide) => slide.image);
