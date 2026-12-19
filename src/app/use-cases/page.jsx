import Link from "next/link";

import PublicShell from "@/components/landing/public-shell";
import { SiteStructuredData } from "@/components/seo/structured-data";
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
        <div className="public-container py-12">
          <p className="wl-eyebrow">Use cases · {USE_CASES.length} guides</p>
          <h1 className="my-5 font-product-display text-4xl tracking-tight sm:text-6xl">
            What are you trying to do?
          </h1>
          <p className="max-w-xl text-lg text-product-text-secondary">
            Pick a goal to see what to ask, how to use the answers and how to tell if it worked.
          </p>
          <nav aria-label="Browse by goal" className="my-8 flex flex-wrap gap-2">
            {[...new Set(USE_CASES.map((item) => item.group))].map((group, i) => (
              <a
                key={group}
                href={"#group-" + i}
                className="rounded-full border border-product-border-control px-4 py-2 text-sm hover:bg-product-bg-inset"
              >
                {group} ↓
              </a>
            ))}
          </nav>
          {[...new Set(USE_CASES.map((item) => item.group))].map((group, i) => (
            <section
              key={group}
              id={"group-" + i}
              className="grid scroll-mt-24 gap-4 border-t border-product-border-subtle py-9 md:grid-cols-[1fr_3fr]"
            >
              <h2 className="font-product-display text-2xl tracking-tight">{group}</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {USE_CASES.filter((item) => item.group === group).map((item) => (
                  <Link
                    key={item.slug}
                    href={"/use-cases/" + item.slug}
                    className="group rounded-2xl border border-product-border-subtle p-6 hover:border-product-text-primary"
                  >
                    <span className="float-right transition-transform group-hover:translate-x-1">
                      →
                    </span>
                    <span className="wl-eyebrow">{item.kind}</span>
                    <h3 className="my-3 text-xl font-semibold tracking-tight">{item.title}</h3>
                    <p className="text-sm leading-relaxed text-product-text-secondary">
                      {item.summary}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      </main>
    </PublicShell>
  );
}
