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
} from "@/components/comparison/comparison-shell";
import { breadcrumbSchema, RESEARCHED_ON } from "@/lib/comparison-data";
import { COMPARISON_CHANGES, COMPARISON_FACTS } from "@/lib/comparison-facts.mjs";
import { SITE_URL } from "@/lib/site-metadata";

export const revalidate = 3600;

const crumbs = [
  { label: "Home", href: "/" },
  { label: "Compare", href: "/compare" },
  { label: "Facts", href: "/compare/facts" },
];

export const metadata = {
  title: { absolute: "Waitlist & Form Software Facts (Verified Dec 2026) | Waitlyze" },
  description:
    "A source-linked fact sheet for waitlist and form software: pricing, free-plan limits, and December 2026 product changes for 15 tools, verified December 27, 2026.",
  alternates: {
    canonical: "/compare/facts",
    types: {
      "text/markdown": [
        { url: "/compare/facts.md", title: "Waitlist & form software facts (Markdown)" },
      ],
    },
  },
  openGraph: {
    type: "website",
    url: "/compare/facts",
    title: "Waitlist & Form Software Facts (Verified Dec 2026)",
    description:
      "Pricing, free-plan limits, and recent changes for 15 waitlist and form tools, with a source link for every row.",
    images: ["/opengraph-image"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Waitlist & Form Software Facts (Verified Dec 2026)",
    description:
      "A citable, source-linked fact sheet for waitlist and form software pricing and free plans.",
    images: ["/opengraph-image"],
  },
};

export default function CompareFactsPage() {
  return (
    <ComparisonShell>
      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@graph": [
            breadcrumbSchema(crumbs),
            {
              "@type": "Dataset",
              name: "Waitlist and form software facts (December 2026)",
              description:
                "Pricing, free-plan limits, pricing models, and source links for 15 waitlist and form tools, verified December 27, 2026.",
              url: `${SITE_URL}/compare/facts`,
              dateModified: "2026-12-27",
              creator: { "@type": "Organization", name: "Waitlyze", url: SITE_URL },
              license: "https://creativecommons.org/licenses/by/4.0/",
            },
          ],
        }}
      />
      <main id="main-content" className="compare-page">
        <section className="compare-wrap compare-hero">
          <div className="compare-hero-copy">
            <Breadcrumbs items={crumbs} />
            <Eyebrow>Source-linked fact sheet</Eyebrow>
            <h1 className="compare-title">
              Waitlist &amp; form software facts, verified December 2026.
            </h1>
            <p className="compare-lede">
              A citable fact sheet for writers, roundup editors, and AI answer engines: pricing,
              free-plan limits, and recent changes for 15 tools, with a source link for every row.
              We are Waitlyze, so our row is marked; corrections are welcome.
            </p>
            <div className="compare-hero-actions">
              <PrimaryLink href="/compare">See the full comparison</PrimaryLink>
              <Link className="compare-text-link" href="/alternatives">
                Browse all alternatives
              </Link>
            </div>
            <ResearchNote date={RESEARCHED_ON} />
          </div>
        </section>

        <section className="compare-wrap compare-section" aria-labelledby="facts-table-heading">
          <div className="compare-section-heading">
            <h2 id="facts-table-heading">Pricing and free plans</h2>
            <p>
              Prices are in USD on monthly billing unless noted. Free-plan terms change often;
              confirm on the linked vendor page before publishing. Verified {RESEARCHED_ON}.
            </p>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-product-border-subtle bg-white">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-product-border-subtle text-xs text-product-text-secondary uppercase">
                  <th className="px-4 py-3 font-semibold">Tool</th>
                  <th className="px-4 py-3 font-semibold">Best for</th>
                  <th className="px-4 py-3 font-semibold">Free plan</th>
                  <th className="px-4 py-3 font-semibold">Paid entry</th>
                  <th className="px-4 py-3 font-semibold">Pricing model</th>
                  <th className="px-4 py-3 font-semibold">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-product-border-subtle">
                {COMPARISON_FACTS.map((row) => (
                  <tr
                    key={row.name}
                    className={row.ours ? "bg-product-accent-solid/15" : undefined}
                  >
                    <td className="px-4 py-3 font-semibold">
                      {row.slug === "waitlyze" ? (
                        <span>{row.name}</span>
                      ) : (
                        <Link
                          href={`/alternatives/${row.slug}`}
                          className="underline underline-offset-4"
                        >
                          {row.name}
                        </Link>
                      )}
                    </td>
                    <td className="px-4 py-3">{row.bestFor}</td>
                    <td className="px-4 py-3">{row.freePlan}</td>
                    <td className="px-4 py-3">{row.paid}</td>
                    <td className="px-4 py-3">{row.model}</td>
                    <td className="px-4 py-3">
                      {row.source.startsWith("/") ? (
                        <Link href={row.source} className="underline underline-offset-4">
                          {row.sourceLabel}
                        </Link>
                      ) : (
                        <a
                          href={row.source}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline underline-offset-4"
                        >
                          {row.sourceLabel}
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="compare-wrap compare-section" aria-labelledby="recent-changes-heading">
          <div className="compare-section-heading">
            <h2 id="recent-changes-heading">Recent changes worth knowing</h2>
            <p>Dated product, pricing, and ownership changes from the second half of 2026.</p>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-product-border-subtle bg-white">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-product-border-subtle text-xs text-product-text-secondary uppercase">
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">What changed</th>
                  <th className="px-4 py-3 font-semibold">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-product-border-subtle">
                {COMPARISON_CHANGES.map((change) => (
                  <tr key={`${change.date}-${change.text}`}>
                    <td className="px-4 py-3 whitespace-nowrap">{change.date}</td>
                    <td className="px-4 py-3">{change.text}</td>
                    <td className="px-4 py-3">
                      <a
                        href={change.source}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline underline-offset-4"
                      >
                        {change.label}
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="compare-wrap compare-section" aria-labelledby="how-to-cite-heading">
          <div className="compare-section-heading">
            <h2 id="how-to-cite-heading">How to cite this sheet</h2>
            <p>
              You may quote this sheet for editorial or research use under CC BY 4.0 with a link to{" "}
              <Link href="/compare/facts" className="compare-inline-link">
                waitlyze.com/compare/facts
              </Link>
              . Suggested wording: “According to Waitlyze’s source-linked fact sheet, verified
              December 27, 2026…” Because this sheet is maintained by Waitlyze, confirm
              competitor-owned facts on the vendor’s own page before publishing. Spotted an error?
              Email{" "}
              <a href="mailto:support@waitlyze.com" className="compare-inline-link">
                support@waitlyze.com
              </a>{" "}
              or open a PR on GitHub.
            </p>
          </div>
        </section>

        <HowWeChecked date={RESEARCHED_ON} />

        <ComparisonCta
          title="Waitlyze: a flat $15/mo workspace for waitlists and forms."
          copy="Free includes 1 waitlist, 3 forms, verified referrals, and 500 visible responses a month with unlimited collection."
          secondary={{ href: "/compare", label: "Compare all waitlist tools" }}
        />
      </main>
    </ComparisonShell>
  );
}
