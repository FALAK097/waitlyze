import { ArrowRight02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";

import {
  Breadcrumbs,
  ComparisonCta,
  ComparisonShell,
  Eyebrow,
  HowWeChecked,
  PrimaryLink,
  ResearchNote,
  StructuredData,
  ToolLogo,
} from "@/components/comparison/comparison-shell";
import { breadcrumbSchema, competitors, RESEARCHED_ON } from "@/lib/comparison-data";
import { SITE_URL } from "@/lib/site-metadata";

const crumbs = [
  { label: "Home", href: "/" },
  { label: "Alternatives", href: "/alternatives" },
];

export const metadata = {
  title: { absolute: "Best Waitlist & Form Builder Alternatives (2026) | Waitlyze" },
  description:
    "Compare Waitlyze with Typeform, Jotform, Fillout, Tally, GetWaitlist, Prefinery, KickoffLabs, and more on free limits, response caps, conversational UX, referrals, and API access.",
  alternates: {
    canonical: "/alternatives",
    types: {
      "text/markdown": [
        { url: "/alternatives.md", title: "Waitlist & Form Software Alternatives (Markdown)" },
      ],
    },
  },
  openGraph: {
    type: "website",
    url: "/alternatives",
    title: "Best Waitlist & Form Builder Alternatives (2026)",
    description:
      "Compare 14 waitlist and conversational form platforms on free limits, pricing models, logic, referrals, and APIs.",
    images: ["/opengraph-image"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Best Waitlist & Form Builder Alternatives (2026)",
    description:
      "Compare 14 waitlist and conversational form platforms on free limits, pricing models, logic, referrals, and APIs.",
    images: ["/opengraph-image"],
  },
};

function AlternativeRow({ competitor }) {
  return (
    <Link
      className="compare-tool-link"
      href={`/alternatives/${competitor.slug}`}
      key={competitor.slug}
    >
      <span className="compare-tool-mark" aria-hidden="true">
        <ToolLogo tool={competitor} size={32} />
      </span>
      <span className="compare-tool-copy">
        <h3>Waitlyze vs {competitor.name}</h3>
        <p>
          <span className="compare-tool-category">{competitor.category}</span>
          {competitor.bestFor}
        </p>
      </span>
      <span className="compare-tool-meta">
        From {competitor.price}
        <HugeiconsIcon className="ml-2 inline" icon={ArrowRight02Icon} size={16} />
      </span>
    </Link>
  );
}

export default function AlternativesPage() {
  const waitlistCompetitors = competitors.filter((c) => c.group !== "forms");
  const formCompetitors = competitors.filter((c) => c.group === "forms");
  return (
    <ComparisonShell>
      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@graph": [
            breadcrumbSchema(crumbs),
            {
              "@type": "ItemList",
              name: "Waitlist and form software alternatives",
              itemListElement: competitors.map((competitor, index) => ({
                "@type": "ListItem",
                position: index + 1,
                name: `Waitlyze vs ${competitor.name}`,
                url: `${SITE_URL}/alternatives/${competitor.slug}`,
              })),
            },
          ],
        }}
      />
      <main id="main-content" className="compare-page">
        <section className="compare-wrap compare-hero">
          <div className="compare-hero-copy">
            <Breadcrumbs items={crumbs} />
            <Eyebrow>Waitlist & form alternatives</Eyebrow>
            <h1 className="compare-title">Find the right form or waitlist platform.</h1>
            <p className="compare-lede">
              Compare 14 platforms side by side across conversational UX, conditional logic,
              referral growth, verified email workflows, and predictable flat pricing.
            </p>
            <div className="compare-hero-actions">
              <PrimaryLink href="/compare/forms">Compare form builders</PrimaryLink>
              <Link className="compare-text-link" href="/compare">
                Compare waitlist tools
              </Link>
            </div>
            <ResearchNote date={RESEARCHED_ON} />
          </div>
        </section>

        <section className="compare-wrap compare-section" aria-labelledby="form-tools">
          <div className="compare-section-heading">
            <h2 id="form-tools">Form, survey &amp; landing platforms</h2>
            <p>
              Eight widely used form and opt-in tools compared on free response caps, custom
              domains, conversational UX, and per-response billing traps.
            </p>
          </div>
          <div className="compare-tool-list">
            {formCompetitors.map((competitor) => (
              <AlternativeRow key={competitor.slug} competitor={competitor} />
            ))}
          </div>
        </section>

        <section className="compare-wrap compare-section" aria-labelledby="dedicated-tools">
          <div className="compare-section-heading">
            <h2 id="dedicated-tools">Dedicated waitlist platforms</h2>
            <p>
              Six focused waitlist tools compared by page design, referral verification, email,
              analytics, and subscriber scaling.
            </p>
          </div>
          <div className="compare-tool-list">
            {waitlistCompetitors.map((competitor) => (
              <AlternativeRow key={competitor.slug} competitor={competitor} />
            ))}
          </div>
        </section>

        <HowWeChecked date={RESEARCHED_ON} />

        <ComparisonCta
          title="Start with the launch, not the feature checklist."
          copy="Waitlyze keeps your page, verified audience, referrals, email, and launch signals together without making the setup feel like a growth-ops project."
          secondary={{ href: "/compare", label: "Compare every tool" }}
        />
      </main>
    </ComparisonShell>
  );
}
