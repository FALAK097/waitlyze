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
import { breadcrumbSchema, RESEARCHED_ON, getCompetitor, waitlyze } from "@/lib/comparison-data";

const crumbs = [
  { label: "Home", href: "/" },
  { label: "Compare", href: "/compare" },
  { label: "Form builders", href: "/compare/forms" },
];

export const revalidate = 3600;

export const metadata = {
  title: {
    absolute: "Form Builder Comparison (2026): Waitlyze vs Typeform, Jotform, Fillout & Tally",
  },
  description:
    "Side-by-side form builder matrix comparing Waitlyze, Typeform, Jotform, Fillout, Tally, Google Forms, and Youform on free limits, custom domains, logic, and monthly pricing.",
  alternates: {
    canonical: "/compare/forms",
    types: {
      "text/markdown": [
        { url: "/compare/forms.md", title: "Form Builder Comparison Matrix (Markdown)" },
      ],
    },
  },
  openGraph: {
    type: "website",
    url: "/compare/forms",
    title: "Form Builder Comparison Matrix (2026) | Waitlyze",
    description:
      "Compare Typeform, Jotform, Fillout, Tally, Youform, Google Forms, and Waitlyze across pricing, logic, custom domains, and waitlist referrals.",
    images: ["/opengraph-image"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Form Builder Comparison Matrix (2026) | Waitlyze",
    description:
      "Compare Typeform, Jotform, Fillout, Tally, Youform, Google Forms, and Waitlyze across pricing, logic, custom domains, and waitlist referrals.",
    images: ["/opengraph-image"],
  },
};

const MATRIX = [
  {
    name: "Waitlyze",
    slug: null,
    freeCap: "1 waitlist + 3 forms, 500 visible/mo (unlimited collected)",
    paidEntry: "$15/mo or $119/yr flat",
    conversational: "Included (1-by-1 + multi-step + classic)",
    customDomain: "Pro ($15/mo)",
    partialSaves: "Pro ($15/mo)",
    referrals: "Built-in verified waitlist referrals",
  },
  {
    name: "Typeform",
    slug: "typeform",
    freeCap: "10 responses/mo total",
    paidEntry: "$39/mo Basic · $79/mo Plus",
    conversational: "Included",
    customDomain: "Custom subdomain on Plus",
    partialSaves: "Paid tiers",
    referrals: "Not built-in",
  },
  {
    name: "Jotform",
    slug: "jotform",
    freeCap: "5 forms, 100 submissions/mo",
    paidEntry: "$39/mo Bronze · $49/mo Silver",
    conversational: "Card form layout",
    customDomain: "Enterprise only",
    partialSaves: "Save & Continue later",
    referrals: "Not built-in",
  },
  {
    name: "Fillout",
    slug: "fillout",
    freeCap: "1,000 responses/mo",
    paidEntry: "$19/mo Starter · $49/mo Pro",
    conversational: "Multi-page forms",
    customDomain: "Business ($89/mo)",
    partialSaves: "Business ($89/mo)",
    referrals: "Not built-in",
  },
  {
    name: "Tally",
    slug: "tally",
    freeCap: "Unlimited standard submissions",
    paidEntry: "$29/mo Pro",
    conversational: "Doc-style sections",
    customDomain: "Pro ($29/mo)",
    partialSaves: "Pro ($29/mo)",
    referrals: "Not built-in",
  },
  {
    name: "Youform",
    slug: "youform",
    freeCap: "Unlimited basic submissions",
    paidEntry: "$29/mo Pro",
    conversational: "Included",
    customDomain: "Pro ($29/mo)",
    partialSaves: "Pro ($29/mo)",
    referrals: "Not built-in",
  },
  {
    name: "Google Forms",
    slug: "google-forms",
    freeCap: "Unlimited (unbranded N/A)",
    paidEntry: "$0 / Google Workspace",
    conversational: "Classic sections only",
    customDomain: "Not supported",
    partialSaves: "Google account autosave",
    referrals: "Not built-in",
  },
];

const FAQS = [
  [
    "Which form builder gives custom domains and branding removal for the lowest flat price?",
    "Waitlyze Pro unlocks custom domains, full branding removal, unlimited forms, unlimited visible responses, partial saves, and unlimited workspace members for $15/month (or $119/year)—less than Typeform Custom subdomain on Plus, Fillout Business ($89/mo), or Tally/Youform Pro ($29/mo).",
  ],
  [
    "Does Waitlyze cut off responses after 500 on Free like Typeform cuts off at 10?",
    "No. Waitlyze never drops or rejects submissions above 500/month on Free. You view your first 500 responses per UTC calendar month cleanly, while extra responses stay saved and unlock with Pro. Each new UTC month gives new responses a fresh allowance. Older overflow stays locked on Free.",
  ],
];

export default function CompareFormsPage() {
  return (
    <ComparisonShell>
      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@graph": [
            breadcrumbSchema(crumbs),
            {
              "@type": "FAQPage",
              mainEntity: FAQS.map(([q, a]) => ({
                "@type": "Question",
                name: q,
                acceptedAnswer: { "@type": "Answer", text: a },
              })),
            },
          ],
        }}
      />
      <main id="main-content" className="compare-page">
        <section className="compare-wrap compare-hero">
          <div className="compare-hero-copy">
            <Breadcrumbs items={crumbs} />
            <Eyebrow>Form builder comparison</Eyebrow>
            <h1 className="compare-title">Waitlyze vs. the modern form builders.</h1>
            <p className="compare-lede">
              Compare free submission ceilings, custom domain paywalls, conversational flows, and
              built-in referral growth across Typeform, Jotform, Fillout, Tally, Youform, and Google
              Forms.
            </p>
            <div className="compare-hero-actions">
              <PrimaryLink href="/tools/form-cost-calculator">
                Calculate your monthly savings
              </PrimaryLink>
              <Link className="compare-text-link" href="/templates">
                Explore form templates
              </Link>
            </div>
            <ResearchNote date={RESEARCHED_ON} />
          </div>
        </section>

        <section className="compare-wrap compare-section" aria-labelledby="forms-matrix-heading">
          <h2 id="forms-matrix-heading" className="sr-only">
            Form Builder Feature and Pricing Matrix
          </h2>
          <div className="overflow-x-auto rounded-2xl border border-product-border-subtle bg-white">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-product-border-subtle text-xs text-product-text-secondary uppercase">
                  <th className="px-4 py-3 font-semibold">Platform</th>
                  <th className="px-4 py-3 font-semibold">Free tier</th>
                  <th className="px-4 py-3 font-semibold">Paid entry</th>
                  <th className="px-4 py-3 font-semibold">Conversational UX</th>
                  <th className="px-4 py-3 font-semibold">Custom domain</th>
                  <th className="px-4 py-3 font-semibold">Partial saves</th>
                  <th className="px-4 py-3 font-semibold">Waitlist referrals</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-product-border-subtle">
                {MATRIX.map((row) => (
                  <tr
                    key={row.name}
                    className={
                      row.slug === null ? "bg-product-accent-solid/15 font-medium" : undefined
                    }
                  >
                    <td className="px-4 py-3 font-semibold">
                      {row.slug ? (
                        <Link
                          href={`/alternatives/${row.slug}`}
                          className="inline-flex items-center gap-2 underline underline-offset-4"
                        >
                          <ToolLogo tool={getCompetitor(row.slug)} size={20} />
                          {row.name}
                        </Link>
                      ) : (
                        <span className="inline-flex items-center gap-2">
                          <ToolLogo tool={waitlyze} size={20} />
                          {row.name}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">{row.freeCap}</td>
                    <td className="px-4 py-3">{row.paidEntry}</td>
                    <td className="px-4 py-3">{row.conversational}</td>
                    <td className="px-4 py-3">{row.customDomain}</td>
                    <td className="px-4 py-3">{row.partialSaves}</td>
                    <td className="px-4 py-3">{row.referrals}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="compare-wrap compare-section" aria-labelledby="forms-faq-heading">
          <h2 id="forms-faq-heading" className="mb-6 font-product-display text-2xl font-semibold">
            Form builder questions
          </h2>
          <dl className="grid max-w-3xl gap-6">
            {FAQS.map(([q, a]) => (
              <div key={q}>
                <dt className="font-semibold text-product-text-primary">{q}</dt>
                <dd className="mt-1.5 text-sm text-product-text-secondary">{a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <HowWeChecked date={RESEARCHED_ON} />

        <ComparisonCta
          title="One flat $15/mo workspace for waitlists and forms."
          copy="Start free with 1 waitlist, 3 forms, and 500 visible responses every month—with unlimited collection."
          secondary={{ href: "/docs/forms", label: "Explore Form Builder" }}
        />
      </main>
    </ComparisonShell>
  );
}
