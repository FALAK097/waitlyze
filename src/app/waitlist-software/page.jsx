import Link from "next/link";

import PublicShell from "@/components/landing/public-shell";
import SignupButton from "@/components/landing/signup-button";
import { SiteStructuredData } from "@/components/seo/structured-data";

import "../landing.css";

export const revalidate = 3600;

export const metadata = {
  title: { absolute: "Viral Waitlist Software with Referrals & Analytics | Waitlyze" },
  description:
    "Launch a branded pre-launch waitlist with double opt-in verification, queue positions, viral referral rewards, fraud protection, and BYO Resend email broadcasts.",
  alternates: {
    canonical: "/waitlist-software",
    types: {
      "text/markdown": [
        { url: "/waitlist-software.md", title: "Waitlyze Waitlist Software (Markdown)" },
      ],
    },
  },
  openGraph: {
    type: "website",
    url: "/waitlist-software",
    title: "Viral Waitlist Software | Waitlyze",
    description:
      "Turn early signups into referrers with hosted launch pages, queue leaderboards, anti-fraud checks, and full-funnel K-factor analytics.",
    images: ["/opengraph-image"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Viral Waitlist Software | Waitlyze",
    description:
      "Turn early signups into referrers with hosted launch pages, queue leaderboards, anti-fraud checks, and full-funnel K-factor analytics.",
    images: ["/opengraph-image"],
  },
};

const faqs = [
  [
    "How do viral waitlist referrals stay fair in Waitlyze?",
    "Referred subscribers must confirm their email address (double opt-in) before points or queue jumps are awarded. Built-in IP-velocity rules, disposable email filters, Cloudflare Turnstile, and a manual fraud review queue block self-referrals.",
  ],
  [
    "How many signups are included on the Free waitlist plan?",
    "Free includes 1 waitlist (plus 3 forms) with 500 visible responses per UTC calendar month and unlimited collection—new subscribers never hit a brick wall.",
  ],
  [
    "Can I convert my launch waitlist into product intake forms later?",
    "Yes. Your workspace holds both Waitlists (/w/slug) and Forms (/f/slug) side-by-side, so once your product launches you can run beta applications, onboarding surveys, and NPS inside the same project list.",
  ],
];

const capabilities = [
  {
    eyebrow: "HOSTED & CUSTOM DOMAINS",
    title: "Launch a branded /w/slug page in minutes",
    body: "Start from 14 launch-ready waitlist templates, edit blocks visually with instant desktop/mobile previews, and connect custom domains on Pro.",
  },
  {
    eyebrow: "VERIFIED REFERRAL LEDGER",
    title: "Reward genuine shares without bot gaming",
    body: "Track points for signups, verified referrals, social follows, and custom webhook events. Only verified subscribers move up the queue.",
  },
  {
    eyebrow: "COHORT BROADCASTS",
    title: "Invite waves via your own Resend domain",
    body: "Send targeted rollout emails, milestone rewards, and launch announcements to confirmed subscribers with open/delivery logs.",
  },
  {
    eyebrow: "K-FACTOR ANALYTICS",
    title: "Know which acquisition sources bring advocates",
    body: "Compare UTM campaigns, organic vs. referred conversion rates, top referrers, geography, and visitor-to-verified conversion.",
  },
];

export default function WaitlistSoftwarePage() {
  return (
    <PublicShell>
      <SiteStructuredData faqs={faqs} />
      <main id="main-content" className="wl-landing wl-root">
        <section className="px-5 pt-12 pb-6 md:pt-16" aria-labelledby="ws-hero-title">
          <div className="wl-hero-copy">
            <p className="wl-eyebrow">PRE-LAUNCH WAITLIST & REFERRAL SOFTWARE</p>
            <h1
              id="ws-hero-title"
              className="max-w-3xl font-product-display text-4xl leading-tight tracking-tight text-balance sm:text-5xl"
            >
              Turn early interest into a verified, high-intent launch list.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-product-text-secondary sm:text-lg">
              Publish a fast pre-launch page, reward verified referrals, prevent self-referral
              fraud, and invite cohorts with your own Resend sender—plus 3 conversational forms
              included in every Free workspace.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <SignupButton>Launch a waitlist free</SignupButton>
              <Link
                href="/templates?kind=WAITLIST"
                className="rounded-full border border-product-border-subtle bg-white px-5 py-2.5 text-sm font-medium text-product-text-primary transition hover:border-product-text-primary"
              >
                Browse 14 waitlist templates
              </Link>
              <Link
                href="/compare"
                className="text-sm font-medium text-product-text-primary underline underline-offset-4"
              >
                Compare waitlist tools
              </Link>
            </div>
          </div>
        </section>

        <section className="wl-section" aria-labelledby="ws-cap-title">
          <div className="wl-section-heading">
            <p className="wl-eyebrow">LAUNCH ENGINE</p>
            <h2 id="ws-cap-title">Everything needed from pre-launch to public rollout.</h2>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {capabilities.map((item) => (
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

        <section className="wl-section wl-faq pt-0" aria-labelledby="ws-faq-title">
          <div className="wl-section-heading">
            <p className="wl-eyebrow">WAITLIST FAQ</p>
            <h2 id="ws-faq-title">Frequently asked questions.</h2>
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
