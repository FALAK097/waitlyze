import Link from "next/link";

import PublicShell from "@/components/landing/public-shell";
import { SiteStructuredData } from "@/components/seo/structured-data";

import "../landing.css";

export const revalidate = 3600;

export const metadata = {
  title: { absolute: "Data Processing Addendum (DPA) Overview | Waitlyze" },
  description:
    "How Waitlyze acts as Data Processor for workspace waitlist and form respondent records under customer instructions, GDPR consent separation, and subprocessors transparency.",
  alternates: {
    canonical: "/dpa",
    types: { "text/markdown": [{ url: "/dpa.md", title: "Waitlyze DPA Overview (Markdown)" }] },
  },
  openGraph: {
    type: "website",
    url: "/dpa",
    title: "Data Processing Addendum (DPA) Overview | Waitlyze",
    description:
      "Roles, processing instructions, export/deletion controls, and subprocessors list for Waitlyze workspaces.",
    images: ["/opengraph-image"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Data Processing Addendum (DPA) Overview | Waitlyze",
    description:
      "Roles, processing instructions, export/deletion controls, and subprocessors list for Waitlyze workspaces.",
    images: ["/opengraph-image"],
  },
};

export default function DpaPage() {
  return (
    <PublicShell>
      <SiteStructuredData />
      <main id="main-content" className="wl-landing wl-root">
        <section className="px-5 pt-12 pb-12 md:pt-16" aria-labelledby="dpa-title">
          <div className="wl-hero-copy max-w-3xl">
            <p className="wl-eyebrow">DATA PROCESSING</p>
            <h1
              id="dpa-title"
              className="mt-2 font-product-display text-4xl leading-tight tracking-tight text-balance sm:text-5xl"
            >
              Data Processing Addendum Overview
            </h1>
            <p className="mt-4 text-base leading-relaxed text-product-text-secondary sm:text-lg">
              You control the respondent and subscriber data collected through your Waitlyze
              projects; Waitlyze processes that data solely to deliver the features you configure.
            </p>

            <div className="mt-8 grid gap-6 rounded-2xl border border-product-border-subtle bg-product-bg-surface p-6 text-sm leading-relaxed text-product-text-secondary sm:p-8">
              <div>
                <h2 className="m-0 font-product-display text-lg font-semibold text-product-text-primary">
                  1. Roles &amp; ownership
                </h2>
                <p className="mt-2 mb-0">
                  Workspace owners act as Data Controllers determining which questions, consent
                  notices, and broadcasts are presented to respondents. Waitlyze acts as Data
                  Processor operating strictly according to workspace settings and API requests.
                </p>
              </div>
              <div>
                <h2 className="m-0 font-product-display text-lg font-semibold text-product-text-primary">
                  2. Export, suppression &amp; deletion
                </h2>
                <p className="mt-2 mb-0">
                  Owners can export responses available under their plan as CSV, honor unsubscribe
                  and suppression lists, or delete individual entries, waitlists, forms, and entire
                  workspaces via Settings or REST API.
                </p>
              </div>
              <div>
                <h2 className="m-0 font-product-display text-lg font-semibold text-product-text-primary">
                  3. Customer-connected providers &amp; subprocessors
                </h2>
                <p className="mt-2 mb-0">
                  Optional integrations you connect directly—such as your own Resend sending key or
                  Composio OAuth app connections—process data under your agreement with those
                  providers. Core platform infrastructure providers are listed on our{" "}
                  <Link href="/subprocessors" className="underline underline-offset-4">
                    Subprocessors page
                  </Link>
                  .
                </p>
              </div>
              <div>
                <h2 className="m-0 font-product-display text-lg font-semibold text-product-text-primary">
                  4. Requests &amp; contact
                </h2>
                <p className="mt-2 mb-0">
                  Questions or DPA execution requests can be sent to{" "}
                  <a href="mailto:support@waitlyze.com" className="underline underline-offset-4">
                    support@waitlyze.com
                  </a>
                  .
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
    </PublicShell>
  );
}
