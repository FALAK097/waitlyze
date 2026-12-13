import Link from "next/link";

import ModeShowcase from "@/components/landing/mode-showcase";
import PublicShell from "@/components/landing/public-shell";
import SignupButton from "@/components/landing/signup-button";
import { SiteStructuredData } from "@/components/seo/structured-data";

import "../landing.css";

export const revalidate = 3600;

export const metadata = {
  title: { absolute: "Conversational Form Builder with Unlimited Collection | Waitlyze" },
  description:
    "Build conversational, multi-step, and classic forms with 18 field types, conditional logic, lead scoring, R2 file uploads, and Form Insights. Free includes 3 forms & 500 visible responses/mo.",
  alternates: {
    canonical: "/form-builder",
    types: {
      "text/markdown": [{ url: "/form-builder.md", title: "Waitlyze Form Builder (Markdown)" }],
    },
  },
  openGraph: {
    type: "website",
    url: "/form-builder",
    title: "Conversational Form Builder | Waitlyze",
    description:
      "Replace Typeform and Jotform with one calm form builder: 18 field types, branching logic, 5 embed modes, and flat $15/mo Pro pricing.",
    images: ["/opengraph-image"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Conversational Form Builder | Waitlyze",
    description:
      "Replace Typeform and Jotform with one calm form builder: 18 field types, branching logic, 5 embed modes, and flat $15/mo Pro pricing.",
    images: ["/opengraph-image"],
  },
};

const faqs = [
  [
    "Can I import an existing form?",
    "Yes. Choose New project, then Import. Bring questions from Google Forms, Typeform, Tally, Jotform, Youform or Fillout. Preview the draft before publishing. Responses stay in the original app.",
  ],
  [
    "What is included in Waitlyze's Free form builder?",
    "Free includes 3 forms (plus 1 waitlist), all 18 field types including NPS and star ratings, conditional logic rules, branching ending screens, 10 MB Cloudflare R2 file uploads, 5 embed modes, and 500 visible responses per UTC calendar month—with unlimited collection so your form never cuts off.",
  ],
  [
    "How does Waitlyze compare to Typeform, Jotform, and Fillout on pricing?",
    "Typeform limits Free to 10 responses per month and starts paid plans around $29/mo for 100 responses. Waitlyze Pro is $15/month (or $119/year) flat per workspace for unlimited forms, unlimited visible/exportable responses, partial submissions, 50 MB file uploads, custom domains, and unlimited team seats.",
  ],
  [
    "Does Waitlyze support Typeform-style one-question-at-a-time forms?",
    "Yes. Pick Conversational mode to present one question per screen with keyboard shortcuts (Enter to advance, 1–9 for choices/ratings), an optional welcome screen, and a progress bar.",
  ],
  [
    "Can I use Waitlyze on my existing HTML form?",
    "Yes. Drop WaitlyzeEmbed.wrapForm('#my-form', { keyId }) onto your static HTML, Webflow, or Framer form to capture responses into Waitlyze with dynamic CSV exports and webhooks.",
  ],
];

const pillars = [
  {
    eyebrow: "4 PRESENTATION MODES",
    title: "Conversational, multi-step, classic, or full landing",
    body: "Switch layouts at any time without rebuilding questions: Typeform-style 1-by-1 flow with Enter/1-9 shortcuts, multi-step wizards, classic single-page intake, or full landing pages.",
  },
  {
    eyebrow: "15 FIELD TYPES",
    title: "NPS, star ratings, multi-select, legal consent, and R2 files",
    body: "Up to 60 fields per form including short/long text, numbers, dropdowns, multi-select pills, checkboxes, consent links, ratings, 0–10 NPS, dates, URLs, E.164 phones, file uploads, hidden UTM fields, and statement cards.",
  },
  {
    eyebrow: "CONDITIONAL LOGIC & SCORING",
    title: "Branching questions, lead tags, points, and endings",
    body: "Evaluate equals, contains, gte, lte, and is_checked rules live in the browser and server-side to show/hide questions, award qualification score, tag leads, disqualify spam, or route custom ending screens.",
  },
  {
    eyebrow: "NO CUTOFF GUARANTEE",
    title: "Unlimited response collection even on Free",
    body: "Free shows 500 responses per UTC calendar month and never shuts off your form on response #501. Extra answers stay safely saved until the next month or until you unlock all history on Pro.",
  },
  {
    eyebrow: "5 EMBED MODES + ANYFORM",
    title: "Inline, popup modal, drawer, FAB, or existing HTML forms",
    body: "Embed with auto-resizing frames, behavioral triggers (delay, scroll %, exit intent), prefill attributes, or capture submissions straight from existing <form> markup.",
  },
  {
    eyebrow: "FORM INSIGHTS",
    title: "Built-in NPS, completion funnel, and dynamic CSV exports",
    body: "Track started vs. completed vs. partial drafts, choice distributions, star histograms, Net Promoter Score segments, and export clean CSVs with selectable question columns.",
  },
];

export default function FormBuilderPage() {
  return (
    <PublicShell>
      <SiteStructuredData faqs={faqs} />
      <main id="main-content" className="wl-landing wl-root">
        <section className="px-5 pt-12 pb-6 md:pt-16" aria-labelledby="fb-hero-title">
          <div className="wl-hero-copy">
            <p className="wl-eyebrow">CONVERSATIONAL & MULTI-STEP FORM BUILDER</p>
            <h1
              id="fb-hero-title"
              className="max-w-3xl font-product-display text-4xl leading-tight tracking-tight text-balance sm:text-5xl"
            >
              Build a form or bring one you already use.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-product-text-secondary sm:text-lg">
              Ask one question at a time or put them all on one page. Start from scratch or import
              questions from Google Forms, Typeform, Tally, Jotform, Youform or Fillout.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <SignupButton callbackURL="/waitlists/new?kind=FORM">Build a form free</SignupButton>
              <SignupButton compact callbackURL="/waitlists/new?kind=FORM&import=1">
                Import a form
              </SignupButton>
              <Link
                href="/demo"
                className="rounded-full border border-product-border-subtle bg-white px-5 py-2.5 text-sm font-medium text-product-text-primary transition hover:border-product-text-primary"
              >
                Try interactive demo
              </Link>
              <Link
                href="/compare/forms"
                className="text-sm font-medium text-product-text-primary underline underline-offset-4"
              >
                Compare vs Typeform, Jotform & Fillout
              </Link>
            </div>
          </div>
        </section>

        <ModeShowcase />

        <section className="wl-section" aria-labelledby="fb-pillars-title">
          <div className="wl-section-heading">
            <p className="wl-eyebrow">BUILT FOR MODERN TEAMS</p>
            <h2 id="fb-pillars-title">Everything a modern form needs, nothing bloated.</h2>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {pillars.map((item) => (
              <article
                key={item.title}
                className="rounded-2xl border border-product-border-subtle bg-product-bg-surface p-6"
              >
                <p className="m-0 text-xs font-semibold tracking-widest text-product-text-secondary uppercase">
                  {item.eyebrow}
                </p>
                <h3 className="mt-2 mb-2 font-product-display text-xl tracking-tight">
                  {item.title}
                </h3>
                <p className="m-0 text-sm leading-relaxed text-product-text-secondary">
                  {item.body}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section className="wl-section wl-faq pt-0" aria-labelledby="fb-faq-title">
          <div className="wl-section-heading">
            <p className="wl-eyebrow">FORM BUILDER FAQ</p>
            <h2 id="fb-faq-title">Common questions before switching.</h2>
          </div>
          <dl className="grid max-w-3xl gap-8">
            {faqs.map(([question, answer]) => (
              <div key={question}>
                <dt className="font-product-display text-lg font-semibold">{question}</dt>
                <dd className="mt-2 text-sm leading-relaxed text-product-text-secondary">
                  {answer}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
    </PublicShell>
  );
}
