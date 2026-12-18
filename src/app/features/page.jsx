import Image from "next/image";
import Link from "next/link";

import FinalCta from "@/components/landing/final-cta";
import IntegrationsShowcase from "@/components/landing/integrations-showcase";
import PublicShell from "@/components/landing/public-shell";
import { JsonLd } from "@/components/seo/json-ld";
import { PRODUCT_IMAGES } from "@/lib/marketing-images.mjs";
import { SITE_URL } from "@/lib/site-metadata";
import { cn } from "@/lib/utils";

import "../landing.css";

export const metadata = {
  title: "Form Builder & Waitlist Features",
  description:
    "Create conversational forms, multi-step surveys, and branded viral waitlists with 18 field types, conditional logic, lead scoring, file uploads, and BYO email or app integrations.",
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

const featureGroups = [
  {
    eyebrow: "01 · FORMS",
    title: "Ask the questions that matter.",
    description:
      "Build classic, multi-step or conversational forms with 18 question types. Use conditional questions and endings when people need different paths.",
    image: PRODUCT_IMAGES.formBuilder,
    alt: "Current Waitlyze form question editor with outline and form settings",
    links: [
      ["Form builder", "/docs/forms"],
      ["Questions and logic", "/docs/form-logic"],
      ["Templates", "/templates"],
    ],
  },
  {
    eyebrow: "02 · WAITLISTS",
    title: "Build interest before your launch.",
    description:
      "Customize a launch page, collect signups and give people a personal referral link. Use queue positions and points to recognize the people bringing others in.",
    image: PRODUCT_IMAGES.waitlistBuilder,
    alt: "Current Waitlyze waitlist builder showing its launch page and signup form",
    links: [
      ["Waitlist software", "/docs/waitlists"],
      ["Referral guide", "/docs/referrals"],
    ],
  },
  {
    eyebrow: "03 · RESPONSES",
    title: "Keep the answers together.",
    description:
      "Read answers, filter by field or score, save a view and export a CSV. Review applications without juggling separate spreadsheets.",
    image: PRODUCT_IMAGES.responses,
    alt: "Current form response table with synthetic answers and statuses",
    links: [
      ["Form responses", "/docs/form-responses"],
      ["Signups and exports", "/docs/subscribers"],
    ],
  },
  {
    eyebrow: "04 · INTEGRATIONS",
    title: "Connect responses to your workflow.",
    description:
      "Use shared workspace connections for forms and waitlists. Map answers to Sheets or Notion, choose notifications and inspect delivery history.",
    image: PRODUCT_IMAGES.integrations,
    alt: "Current workspace Connect catalog with supported app options",
    links: [
      ["Integration guide", "/docs/integrations/overview"],
      ["Google Sheets", "/docs/integrations/google-sheets"],
    ],
  },
  {
    eyebrow: "05 · INSIGHTS",
    title: "Understand what people are telling you.",
    description:
      "See answer distributions, ratings and NPS. Review form starts and completions, or use waitlist analytics to understand acquisition and referrals.",
    image: PRODUCT_IMAGES.insights,
    alt: "Current form insights showing NPS and rating distributions for sample responses",
    links: [
      ["Analytics and insights", "/docs/analytics"],
      ["Form responses", "/docs/form-responses"],
    ],
  },
  {
    eyebrow: "06 · PUBLISHING",
    title: "From private draft to a link you can share.",
    description:
      "Try your form, review the publish preview and go live when ready. Share a hosted URL, embed it on your site or configure a custom domain.",
    image: PRODUCT_IMAGES.publish,
    alt: "Current form Share panel with hosted link and preview",
    links: [
      ["Publishing", "/docs/publishing"],
      ["Embeds", "/docs/embed"],
      ["Custom domains", "/docs/domains"],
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
            name: "Forms and Waitlist Features",
            description: "Build forms and waitlists, publish them and understand the responses.",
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
      <main id="main-content" className="public-container">
        <header className="grid items-center gap-10 py-16 sm:py-20 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14 lg:py-24">
          <div>
            <p className="wl-eyebrow">WAITLYZE FEATURES</p>
            <h1 className="mt-4 max-w-2xl font-product-display text-5xl leading-[1.04] font-semibold tracking-tight text-balance sm:text-6xl">
              Your forms and waitlists, from draft to response.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-product-text-secondary">
              Ask questions, collect applications or grow an audience. Build, publish and review
              responses in one workspace.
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
              src={PRODUCT_IMAGES.formBuilder}
              alt="Waitlyze form question editor with a live preview and form settings"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 55vw"
              className="object-contain object-top"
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
                className={cn(
                  "overflow-hidden rounded-2xl border border-product-border-subtle bg-product-bg-surface",
                  index === 0 || index === featureGroups.length - 1
                    ? "md:col-span-2 md:grid md:grid-cols-2"
                    : "",
                )}
                aria-labelledby={headingId(index)}
              >
                <div
                  className={cn(
                    "relative aspect-[1.65] overflow-hidden bg-product-bg-inset",
                    index === 0 || index === featureGroups.length - 1
                      ? "md:aspect-auto md:min-h-full"
                      : "",
                  )}
                >
                  <Image
                    src={group.image}
                    alt={group.alt}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-contain object-top"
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
