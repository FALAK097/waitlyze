import Link from "next/link";

import PublicShell from "@/components/landing/public-shell";
import { SiteStructuredData } from "@/components/seo/structured-data";
import { Badge } from "@/components/ui/badge";
import { USE_CASES } from "@/lib/use-cases-data";

import "../landing.css";

export const revalidate = 3600;

export const metadata = {
  title: { absolute: "Waitlist & Form Use Cases (Beta, NPS, Lead Intake, Events) | Waitlyze" },
  description:
    "Explore how teams use Waitlyze across viral waitlists, SaaS beta applications, multi-step lead scoring, customer NPS surveys, event capacity overflow, and job intake.",
  alternates: {
    canonical: "/use-cases",
    types: { "text/markdown": [{ url: "/use-cases.md", title: "Waitlyze Use Cases (Markdown)" }] },
  },
  openGraph: {
    type: "website",
    url: "/use-cases",
    title: "Waitlist & Form Use Cases | Waitlyze",
    description:
      "Practical playbooks for beta waitlists, conversational lead qualification, NPS feedback, events, and hiring intake.",
    images: ["/opengraph-image"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Waitlist & Form Use Cases | Waitlyze",
    description:
      "Practical playbooks for beta waitlists, conversational lead qualification, NPS feedback, events, and hiring intake.",
    images: ["/opengraph-image"],
  },
};

export default function UseCasesPage() {
  return (
    <PublicShell>
      <SiteStructuredData />
      <main id="main-content" className="wl-landing wl-root">
        <section className="public-container pt-12 pb-6 md:pt-16" aria-labelledby="uc-hub-title">
          <div className="wl-hero-copy">
            <p className="wl-eyebrow">WORKFLOW PLAYBOOKS</p>
            <h1
              id="uc-hub-title"
              className="max-w-3xl font-product-display text-4xl leading-tight tracking-tight text-balance sm:text-5xl"
            >
              Built for every launch list, intake flow, and survey loop.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-product-text-secondary sm:text-lg">
              See how product teams run waitlists and conversational forms in one workspace without
              paying extra per response tier.
            </p>
          </div>
        </section>

        <section className="wl-section pt-4">
          <div className="grid gap-5 md:grid-cols-2">
            {USE_CASES.map((item) => (
              <Link
                key={item.slug}
                href={`/use-cases/${item.slug}`}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-product-border-subtle bg-product-bg-surface p-6 no-underline transition hover:border-product-text-primary"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold tracking-widest text-product-text-secondary uppercase">
                      {item.eyebrow}
                    </span>
                    <Badge variant="outline">{item.kind === "FORM" ? "Form" : "Waitlist"}</Badge>
                  </div>
                  <h2 className="mt-2 mb-2 font-product-display text-xl font-semibold text-product-text-primary">
                    {item.title}
                  </h2>
                  <p className="m-0 text-sm leading-relaxed text-product-text-secondary">
                    {item.summary}
                  </p>
                </div>
                <span className="text-sm font-medium text-product-text-primary underline underline-offset-4">
                  Explore playbook
                </span>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </PublicShell>
  );
}
