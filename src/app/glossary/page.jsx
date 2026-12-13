import Link from "next/link";

import PublicShell from "@/components/landing/public-shell";
import { SiteStructuredData } from "@/components/seo/structured-data";
import { GLOSSARY_TERMS } from "@/lib/glossary-data";

import "../landing.css";

export const revalidate = 3600;

export const metadata = {
  title: { absolute: "Waitlist & Form Builder Glossary (15 Core Terms) | Waitlyze" },
  description:
    "Plain-English definitions for conversational forms, conditional logic, partial submissions, Net Promoter Score, double opt-in, referral waitlists, and K-factor.",
  alternates: {
    canonical: "/glossary",
    types: { "text/markdown": [{ url: "/glossary.md", title: "Waitlyze Glossary (Markdown)" }] },
  },
  openGraph: {
    type: "website",
    url: "/glossary",
    title: "Form & Waitlist Glossary | Waitlyze",
    description:
      "Clear technical definitions for modern form builders, survey analytics, and referral launch queues.",
    images: ["/opengraph-image"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Form & Waitlist Glossary | Waitlyze",
    description:
      "Clear technical definitions for modern form builders, survey analytics, and referral launch queues.",
    images: ["/opengraph-image"],
  },
};

export default function GlossaryPage() {
  return (
    <PublicShell>
      <SiteStructuredData />
      <main id="main-content" className="wl-landing wl-root">
        <section
          className="public-container pt-12 pb-6 md:pt-16"
          aria-labelledby="glossary-hub-title"
        >
          <div className="wl-hero-copy">
            <p className="wl-eyebrow">GLOSSARY · FORMS & LAUNCHES</p>
            <h1
              id="glossary-hub-title"
              className="max-w-3xl font-product-display text-4xl leading-tight tracking-tight text-balance sm:text-5xl"
            >
              Clear definitions behind high-converting forms & waitlists.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-product-text-secondary sm:text-lg">
              Concise reference definitions across conversational UX, conditional logic, compliance,
              and pre-launch growth metrics.
            </p>
          </div>
        </section>

        <section className="wl-section pt-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {GLOSSARY_TERMS.map((item) => (
              <Link
                key={item.slug}
                href={`/glossary/${item.slug}`}
                className="flex flex-col justify-between gap-3 rounded-xl border border-product-border-subtle bg-product-bg-surface p-5 no-underline transition hover:border-product-text-primary"
              >
                <div>
                  <h2 className="m-0 font-product-display text-lg font-semibold text-product-text-primary">
                    {item.term}
                  </h2>
                  <p className="mt-2 mb-0 text-sm leading-relaxed text-product-text-secondary">
                    {item.shortDefinition}
                  </p>
                </div>
                <span className="text-xs font-medium text-product-text-primary underline underline-offset-4">
                  Read definition
                </span>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </PublicShell>
  );
}
