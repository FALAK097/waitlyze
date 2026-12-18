import { FORM_STARTERS } from "./form-starters.mjs";
// Gallery metadata for the public template gallery (/templates) and unified creation flow.
// Pure data + helpers: safe to import from server components, the sitemap,
// and client components (no dependencies, no zod).

export const WAITLIST_TEMPLATE_IDS = [
  "simple",
  "saas",
  "ai",
  "mobile",
  "creator",
  "community",
  "event",
  "commerce",
  "developer",
  "podcast",
  "restaurant",
  "fitness",
  "nonprofit",
  "blank",
];

export const FORM_TEMPLATE_IDS = [
  "form-blank",
  "form-beta-application",
  "form-lead-qualification",
  "form-nps-feedback",
  "form-contact",
  "form-event-registration",
  "form-job-application",
  ...FORM_STARTERS.map((item) => item.id),
];

export const TEMPLATE_IDS = [...WAITLIST_TEMPLATE_IDS, ...FORM_TEMPLATE_IDS];
export const TEMPLATE_COUNTS = Object.freeze({
  total: TEMPLATE_IDS.length,
  waitlists: WAITLIST_TEMPLATE_IDS.length,
  forms: FORM_TEMPLATE_IDS.length,
});

export function isTemplateId(value) {
  return TEMPLATE_IDS.includes(value);
}

export function isFormTemplateId(value) {
  return FORM_TEMPLATE_IDS.includes(value);
}

export function templateKind(id) {
  return isFormTemplateId(id) ? "FORM" : "WAITLIST";
}

const gallery = {
  simple: {
    kind: "WAITLIST",
    useCase: "One focused signup screen for any launch.",
    bestFor: ["Validating an idea fast", "Coming-soon pages", "Minimal first launches"],
    seoTitle: "Free Simple Waitlist Landing Page Template",
    seoDescription:
      "Free simple one-screen waitlist landing page template with headline, single email signup form, and verified referrals. Customize and publish in minutes.",
  },
  saas: {
    kind: "WAITLIST",
    useCase: "A screenshot-led beta page with proof and answers.",
    bestFor: ["B2B beta launches", "Product-led onboarding", "Founding-team pricing"],
    seoTitle: "Free SaaS Beta Waitlist Landing Page Template",
    seoDescription:
      "Free SaaS beta waitlist landing page template with product screenshots, customer logos, product benefits, and FAQs. Customize and launch your beta for $0.",
  },
  ai: {
    kind: "WAITLIST",
    useCase: "A dark, demo-led page for an AI launch.",
    bestFor: ["AI product previews", "Monthly cohort access", "Research-preview signups"],
    seoTitle: "Free AI Product Waitlist Landing Page Template",
    seoDescription:
      "Free dark-mode AI product waitlist landing page template with workflow demo, cohort access rules, and verified referral queue. Publish free with Waitlyze.",
  },
  mobile: {
    kind: "WAITLIST",
    useCase: "A playful app launch page with tester love.",
    bestFor: ["iOS and Android launches", "Consumer app betas", "Launch-day download lists"],
    seoTitle: "Free Mobile App Waitlist Landing Page Template",
    seoDescription:
      "Free mobile app waitlist landing page template for iOS and Android launches with phone mockup, beta tester quotes, and referral queue positions.",
  },
  creator: {
    kind: "WAITLIST",
    useCase: "An editorial signup page with reader proof.",
    bestFor: ["Newsletters", "Creator launches", "Paid-subscriber funnels"],
    seoTitle: "Free Newsletter & Creator Waitlist Template",
    seoDescription:
      "Free editorial newsletter waitlist landing page template with reader testimonials, issue highlights, and email signup. Customize your creator launch for free.",
  },
  community: {
    kind: "WAITLIST",
    useCase: "An invite-only page with member proof and referrals.",
    bestFor: ["Private communities", "Membership launches", "Referral-driven growth"],
    seoTitle: "Free Community & Membership Waitlist Template",
    seoDescription:
      "Free invite-only community waitlist landing page template with member stories, queue ranking, and referral reward tiers.",
  },
  event: {
    kind: "WAITLIST",
    useCase: "A bold agenda page for a live date.",
    bestFor: ["Live workshops", "Course cohorts", "In-person sessions"],
    seoTitle: "Free Event & Cohort Waitlist Landing Page Template",
    seoDescription:
      "Free event and course cohort waitlist landing page template with agenda schedule, speaker proof, and seat reservation form.",
  },
  commerce: {
    kind: "WAITLIST",
    useCase: "A slow-luxe product story with reservation intent.",
    bestFor: ["Small-batch pre-orders", "Product drops", "Batch-one reservations"],
    seoTitle: "Free Pre-Order & Product Drop Waitlist Template",
    seoDescription:
      "Free e-commerce pre-order and product drop waitlist landing page template with batch reservation form and early-access referral perks.",
  },
  developer: {
    kind: "WAITLIST",
    useCase: "A docs-first page with workflow, proof, and access contract.",
    bestFor: ["Developer tools", "API betas", "Infrastructure launches"],
    seoTitle: "Free Developer Tool & API Beta Waitlist Template",
    seoDescription:
      "Free docs-first developer tool and API beta waitlist landing page template with technical workflow steps, architecture proof, and early-access signup.",
  },
  podcast: {
    kind: "WAITLIST",
    useCase: "A trailer-led page that turns listeners into subscribers.",
    bestFor: ["New shows", "Episode-zero launches", "Listener funnels"],
    seoTitle: "Free Podcast Launch Waitlist Landing Page Template",
    seoDescription:
      "Free podcast launch waitlist landing page template with trailer preview, episode rundown, listener testimonials, and launch-day alerts.",
  },
  restaurant: {
    kind: "WAITLIST",
    useCase: "A seasonal opening page with tastings and seats.",
    bestFor: ["Restaurant openings", "Tasting lists", "Reservation interest"],
    seoTitle: "Free Restaurant Opening & Tasting Waitlist Template",
    seoDescription:
      "Free restaurant opening waitlist landing page template for soft openings, tasting menus, and first-seating reservations.",
  },
  fitness: {
    kind: "WAITLIST",
    useCase: "A high-energy cohort page with proof and a start date.",
    bestFor: ["Fitness cohorts", "Challenge programs", "Coaching launches"],
    seoTitle: "Free Fitness Program & Coaching Waitlist Template",
    seoDescription:
      "Free fitness program and coaching cohort waitlist landing page template with transformation testimonials, cohort details, and a start-date signup form.",
  },
  nonprofit: {
    kind: "WAITLIST",
    useCase: "A community cause page with transparent impact.",
    bestFor: ["Community projects", "Fundraising interest", "Volunteer signups"],
    seoTitle: "Free Nonprofit & Community Cause Waitlist Template",
    seoDescription:
      "Free nonprofit and community cause waitlist landing page template with impact metrics, supporter mobilization, and verified referral sharing.",
  },
  blank: {
    kind: "WAITLIST",
    useCase: "Only the essentials: a hero and a signup form.",
    bestFor: ["Starting from scratch", "Custom page structures", "Experienced builders"],
    seoTitle: "Free Blank Waitlist Landing Page Template",
    seoDescription:
      "Free minimalist blank waitlist landing page template with a clean hero, email verification form, and full visual builder customization.",
  },
  "form-blank": {
    kind: "FORM",
    presentationMode: "Classic",
    useCase: "Start with your own questions.",
    bestFor: ["Custom forms"],
    seoTitle: "Free Blank Form Template for Custom Surveys",
    seoDescription:
      "Start with a free blank form template and add custom questions. Choose classic, multi-step, or conversational layouts, then preview and publish with Waitlyze.",
  },
  "form-beta-application": {
    kind: "FORM",
    presentationMode: "Conversational 1-by-1",
    useCase: "Screen early-access applicants one question at a time and fast-track VIP fits.",
    bestFor: ["Private beta onboarding", "Founder discovery", "VIP priority scoring"],
    seoTitle: "Free Beta Application Form Template (Conversational)",
    seoDescription:
      "Free Typeform-style conversational beta application form template with conditional logic, automatic priority scoring, and optional waitlist queue ranking.",
  },
  "form-lead-qualification": {
    kind: "FORM",
    presentationMode: "Multi-step",
    useCase:
      "Qualify inbound B2B leads across company size, budget, and timeline with branching outcomes.",
    bestFor: ["B2B sales intake", "Agency discovery", "Demo qualification"],
    seoTitle: "Free B2B Lead Qualification Form Template",
    seoDescription:
      "Free multi-step B2B lead qualification form template with conditional routing, hidden UTM tracking, and Slack/HubSpot-ready webhook payloads.",
  },
  "form-nps-feedback": {
    kind: "FORM",
    presentationMode: "Conversational 1-by-1",
    useCase:
      "Measure Net Promoter Score (0–10) and capture qualitative follow-ups anonymously or by email.",
    bestFor: ["Customer NPS surveys", "PMF validation", "Post-onboarding pulse checks"],
    seoTitle: "Free NPS & Product Feedback Survey Template",
    seoDescription:
      "Free conversational NPS (0–10) and customer feedback form template with conditional follow-up questions and real-time score distribution charts.",
  },
  "form-contact": {
    kind: "FORM",
    presentationMode: "Classic",
    useCase:
      "A fast, spam-protected contact form with topic routing and repeat submissions allowed.",
    bestFor: ["Website contact pages", "Support requests", "Partnership inquiries"],
    seoTitle: "Free Contact & Inquiry Form Template",
    seoDescription:
      "Free responsive website contact form template with Turnstile anti-spam protection, instant Slack/Discord notifications, and allow-multiple submissions.",
  },
  "form-event-registration": {
    kind: "FORM",
    presentationMode: "Multi-step",
    useCase:
      "Register attendees with dietary/session picks, seat caps, and automatic overflow waitlist.",
    bestFor: ["Workshops & webinars", "Community meetups", "Capacity-capped cohorts"],
    seoTitle: "Free Event Registration Form Template with Capacity Caps",
    seoDescription:
      "Free multi-step event registration form template featuring automatic response caps, closing dates, and overflow waitlist capture.",
  },
  "form-job-application": {
    kind: "FORM",
    presentationMode: "Multi-step",
    useCase:
      "Collect candidate details, portfolio links, and PDF resumes stored directly in Cloudflare R2.",
    bestFor: ["Startup hiring", "Design partner intake", "Contractor screening"],
    seoTitle: "Free Job Application Form Template with Resume Upload",
    seoDescription:
      "Free multi-step job application form template with secure resume PDF uploads, portfolio URL validation, and candidate scoring.",
  },
  ...Object.fromEntries(
    FORM_STARTERS.map((item) => [
      item.id,
      {
        kind: "FORM",
        name: item.name,
        presentationMode: {
          classic: "Classic",
          multistep: "Multi-step",
          conversational: "Conversational 1-by-1",
        }[item.mode],
        useCase: item.description,
        bestFor: item.bestFor,
        seoTitle: item.seoTitle ?? "Free " + item.name + " Form Template",
        seoDescription:
          item.description + " Customize the questions, preview and publish with Waitlyze.",
      },
    ]),
  ),
};

export function getGalleryMeta(id) {
  return gallery[id] || null;
}

export function listGalleryMetaByKind(kind) {
  return TEMPLATE_IDS.filter((id) => gallery[id]?.kind === kind).map((id) => ({
    id,
    ...gallery[id],
  }));
}
