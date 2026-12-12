import Image from "next/image";
import Link from "next/link";

import FinalCta from "@/components/landing/final-cta";
import IntegrationsShowcase from "@/components/landing/integrations-showcase";
import PublicShell from "@/components/landing/public-shell";
import { JsonLd } from "@/components/seo/json-ld";
import { SITE_URL } from "@/lib/site-metadata";

import "../landing.css";

export const metadata = {
  title: "Form Builder & Waitlist Features",
  description:
    "Create conversational forms, multi-step surveys, and branded viral waitlists with 15 field types, conditional logic, lead scoring, file uploads, and BYO email or app integrations.",
  alternates: {
    canonical: "/features",
    types: {
      "text/markdown": [{ url: "/features.md", title: "Waitlyze Features (Markdown)" }],
    },
  },
  openGraph: {
    type: "website",
    url: "/features",
    title: "Form Builder & Waitlist Features | Waitlyze",
    description:
      "Conversational forms, conditional logic, verified waitlists, email broadcasts, and integrations in one workspace.",
    images: ["/opengraph-image"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Form Builder & Waitlist Features | Waitlyze",
    description:
      "Conversational forms, conditional logic, verified waitlists, email broadcasts, and integrations in one workspace.",
    images: ["/opengraph-image"],
  },
};

const ASSET_BASE = "https://assets.waitlyze.com";
const ASSET_VERSION = "v=4";

const featureGroups = [
  {
    eyebrow: "01 · BUILD FORMS & PAGES",
    title: "Conversational forms, multi-step flows, and full waitlist pages.",
    description:
      "Switch cleanly between Typeform-style one-question-at-a-time forms, multi-step wizards, classic single-page forms, and full launch landing pages with 20 starter templates.",
    image: "showcase-builder-4k.png",
    alt: "Waitlyze visual page and form builder with editable blocks and live preview",
    links: [
      ["Form builder", "/form-builder"],
      ["Visual page builder", "/docs/page-builder"],
      ["20 starter templates", "/templates"],
    ],
  },
  {
    eyebrow: "02 · LOGIC, SCORING & UPLOADS",
    title: "15 rich question types, branching endings, and R2 file uploads.",
    description:
      "Collect NPS (0–10), star ratings, multi-select pills, dates, URLs, legal consent links, hidden UTM fields, and files up to 50 MB—then route respondents or score leads automatically.",
    image: "showcase-referral-4k.png",
    alt: "Waitlyze subscriber referral page and post-submission confirmation experience",
    links: [
      ["Forms documentation", "/docs/forms"],
      ["Interactive demo", "/demo"],
    ],
  },
  {
    eyebrow: "03 · MANAGE RESPONSES",
    title: "Unlimited collection, dynamic columns, and instant CSV.",
    description:
      "Never shut off a live form. Even Free collects unlimited entries while showing 500/month, with custom question columns, lead tags, partial draft capture on Pro, and clean CSV export.",
    image: "showcase-subscribers-4k.png",
    alt: "Waitlyze response and subscriber table with filters, profiles, and dynamic export",
    links: [
      ["Subscriber & response management", "/docs/subscribers"],
      ["Compare form builders", "/compare/forms"],
    ],
  },
  {
    eyebrow: "04 · ENGAGE & AUTOMATE",
    title: "Send confirmations, receipts, and launches with your sender.",
    description:
      "Trigger double opt-in links, respondent confirmation receipts, targeted email broadcasts, and automated sequences through your verified Resend domain.",
    image: "showcase-emails-4k.png",
    alt: "Waitlyze email workspace with a broadcast composer and campaign history",
    links: [
      ["Email setup", "/docs/email"],
      ["Broadcasts and automations", "/docs/broadcasts"],
    ],
  },
  {
    eyebrow: "05 · INSIGHTS & REFER-A-FRIEND",
    title: "Measure question drop-off, NPS scores, and viral K-factor.",
    description:
      "Inspect per-question choice distributions, Net Promoter Score segments, search open-text answers, and track verified referrals across UTM channels.",
    image: "showcase-analytics-4k.png",
    alt: "Waitlyze analytics dashboard with Form Insights, conversion funnel, and referral metrics",
    links: [
      ["Launch analytics & insights", "/docs/analytics"],
      ["Verified referrals", "/docs/referrals"],
    ],
  },
  {
    eyebrow: "06 · CONNECT",
    title: "Bring your launch tools together.",
    description:
      "Embed your signup form, send signups via API, connect launch tools, or configure your email sender.",
    image: "showcase-publish-4k.png",
    alt: "Waitlyze publishing options for a hosted waitlist page, embedded form, API, and custom domain",
    links: [
      ["Integrations overview", "/docs/integrations/overview"],
      ["Email sender setup", "/docs/resend"],
      ["API and webhooks", "/docs/webhooks"],
      ["Embed forms", "/docs/embed"],
    ],
  },
];

const headingId = (index) => `feature-group-${index + 1}`;

export default function FeaturesPage() {
  return (
    <PublicShell>
      <JsonLd
        data={[
          {
            "@type": "WebPage",
            "@id": `${SITE_URL}/features#webpage`,
            url: `${SITE_URL}/features`,
            name: "Waitlist Software Features",
            description:
              "Waitlyze features for building, growing, engaging, and measuring a launch waitlist.",
            isPartOf: { "@id": `${SITE_URL}/#website` },
            about: { "@id": `${SITE_URL}/#software` },
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
              {
                "@type": "ListItem",
                position: 2,
                name: "Features",
                item: `${SITE_URL}/features`,
              },
            ],
          },
        ]}
      />
      <main id="main-content" className="mx-auto w-full max-w-[1120px] px-5 sm:px-6">
        <header className="grid items-center gap-10 py-16 sm:py-20 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14 lg:py-24">
          <div>
            <p className="wl-eyebrow">WAITLYZE FEATURES</p>
            <h1 className="mt-4 max-w-2xl font-product-display text-5xl leading-[1.04] font-semibold tracking-tight text-balance sm:text-6xl">
              Your waitlist, from first page to launch day.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-product-text-secondary">
              Build your page, bring in the right people, and keep the launch moving from one
              workspace.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/pricing"
                className="inline-flex min-h-11 items-center justify-center rounded-full border border-product-text-primary bg-product-accent-solid px-5 font-medium text-product-accent-label transition-colors hover:bg-product-accent-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
              >
                See plans
              </Link>
              <Link
                href="/docs"
                className="inline-flex min-h-11 items-center justify-center rounded-full border border-product-border-subtle px-5 font-medium transition-colors hover:bg-product-bg-inset focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
              >
                Read the docs
              </Link>
            </div>
          </div>
          <div className="relative aspect-[1.35] overflow-hidden rounded-2xl border border-product-border-subtle bg-product-bg-inset shadow-sm">
            <Image
              src={`${ASSET_BASE}/showcase-builder-4k.png?${ASSET_VERSION}`}
              alt="Waitlyze visual page builder with a live preview of a branded waitlist page"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 55vw"
              className="object-cover object-top"
            />
          </div>
        </header>

        <section className="pb-20 sm:pb-24" aria-labelledby="feature-list-title">
          <div className="mb-8 flex flex-col gap-3 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="wl-eyebrow">ONE WORKSPACE, EVERY STAGE</p>
              <h2
                id="feature-list-title"
                className="mt-3 font-product-display text-3xl font-semibold tracking-tight text-balance sm:text-4xl"
              >
                The tools behind a thoughtful launch.
              </h2>
            </div>
            <p className="max-w-md text-product-text-secondary">
              Start with the essentials and add more as your audience grows.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {featureGroups.map((group, index) => (
              <article
                key={group.eyebrow}
                className={`overflow-hidden rounded-2xl border border-product-border-subtle bg-product-bg-surface ${index === 0 || index === featureGroups.length - 1 ? "md:col-span-2 md:grid md:grid-cols-2" : ""}`}
                aria-labelledby={headingId(index)}
              >
                <div
                  className={`relative aspect-[1.65] overflow-hidden bg-product-bg-inset ${index === 0 || index === featureGroups.length - 1 ? "md:aspect-auto md:min-h-full" : ""}`}
                >
                  <Image
                    src={`${ASSET_BASE}/${group.image}?${ASSET_VERSION}`}
                    alt={group.alt}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover object-top"
                  />
                </div>
                <div className="p-6 sm:p-8">
                  <p className="text-xs font-semibold tracking-[0.14em] text-product-text-secondary">
                    {group.eyebrow}
                  </p>
                  <h3
                    id={headingId(index)}
                    className="mt-3 font-product-display text-2xl leading-tight font-semibold tracking-tight text-balance"
                  >
                    {group.title}
                  </h3>
                  <p className="mt-3 leading-relaxed text-product-text-secondary">
                    {group.description}
                  </p>
                  <ul className="mt-6 flex flex-wrap gap-2">
                    {group.links.map(([label, href]) => (
                      <li key={label}>
                        <Link
                          href={href}
                          className="inline-flex min-h-9 items-center rounded-full border border-product-border-subtle px-3 text-sm font-medium transition-colors hover:bg-product-bg-inset hover:text-product-success-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
                        >
                          {label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section
          id="integrations"
          className="pb-20 sm:pb-24"
          aria-labelledby="features-integrations-title"
        >
          <div className="mb-8 flex flex-col gap-3 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="wl-eyebrow">INTEGRATIONS & AUTOMATIONS</p>
              <h2
                id="features-integrations-title"
                className="mt-3 font-product-display text-3xl font-semibold tracking-tight text-balance sm:text-4xl"
              >
                Connected to the apps your team relies on.
              </h2>
            </div>
            <p className="max-w-md text-product-text-secondary">
              Connect third-party apps with one-click OAuth, configure signed webhooks, and connect
              your email sender in Settings → Integrations.
            </p>
          </div>
          <IntegrationsShowcase />
        </section>

        <div className="pb-16 sm:pb-24">
          <FinalCta />
        </div>
      </main>
    </PublicShell>
  );
}
