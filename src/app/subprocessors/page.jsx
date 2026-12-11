import Link from "next/link";

import PublicShell from "@/components/landing/public-shell";
import { SiteStructuredData } from "@/components/seo/structured-data";

import "../landing.css";

export const revalidate = 3600;

export const metadata = {
  title: { absolute: "Subprocessors | Waitlyze" },
  description:
    "Infrastructure and third-party service providers supporting Waitlyze hosting, storage, billing, telemetry, and customer-connected integrations.",
  alternates: {
    canonical: "/subprocessors",
    types: {
      "text/markdown": [{ url: "/subprocessors.md", title: "Waitlyze Subprocessors (Markdown)" }],
    },
  },
  openGraph: {
    type: "website",
    url: "/subprocessors",
    title: "Subprocessors | Waitlyze",
    description:
      "Transparent list of core infrastructure providers and customer-configured integrations used by Waitlyze.",
    images: ["/opengraph-image"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Subprocessors | Waitlyze",
    description:
      "Transparent list of core infrastructure providers and customer-configured integrations used by Waitlyze.",
    images: ["/opengraph-image"],
  },
};

const rows = [
  {
    name: "Cloudflare (Workers, D1, R2, Turnstile)",
    purpose: "Application compute, D1 SQL storage, R2 file upload storage, bot verification",
    activation: "Core platform infrastructure",
  },
  {
    name: "Dodo Payments / Polar.sh",
    purpose: "Subscription checkout, tax handling, and Pro workspace billing portal",
    activation: "Active on Pro upgrades",
  },
  {
    name: "Resend",
    purpose: "Transactional account notices and customer BYOE email sending",
    activation: "Account emails + customer BYO key",
  },
  {
    name: "Composio",
    purpose: "Optional customer-authorized app triggers (Slack, HubSpot, Notion, Sheets, etc.)",
    activation: "Only when enabled by workspace owner",
  },
  {
    name: "PostHog",
    purpose: "Aggregated product usage telemetry inside app & website",
    activation: "Platform telemetry",
  },
];

export default function SubprocessorsPage() {
  return (
    <PublicShell>
      <SiteStructuredData />
      <main id="main-content" className="wl-landing wl-root">
        <section className="px-5 pt-12 pb-12 md:pt-16" aria-labelledby="sub-title">
          <div className="wl-hero-copy max-w-4xl">
            <p className="wl-eyebrow">TRANSPARENCY</p>
            <h1
              id="sub-title"
              className="mt-2 font-product-display text-4xl leading-tight tracking-tight text-balance sm:text-5xl"
            >
              Waitlyze Subprocessors
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-product-text-secondary sm:text-lg">
              Infrastructure and optional customer-connected services that process Waitlyze account
              or workspace data.
            </p>

            <div className="mt-8 overflow-x-auto rounded-2xl border border-product-border-subtle bg-product-bg-surface">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-product-border-subtle text-xs text-product-text-secondary uppercase">
                    <th className="px-5 py-3.5 font-semibold">Provider</th>
                    <th className="px-5 py-3.5 font-semibold">Purpose</th>
                    <th className="px-5 py-3.5 font-semibold">Scope</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-product-border-subtle">
                  {rows.map((row) => (
                    <tr key={row.name}>
                      <td className="px-5 py-3.5 font-semibold text-product-text-primary">
                        {row.name}
                      </td>
                      <td className="px-5 py-3.5 text-product-text-secondary">{row.purpose}</td>
                      <td className="px-5 py-3.5 text-xs text-product-text-secondary">
                        {row.activation}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-6 flex flex-wrap gap-6 text-sm">
              <Link href="/security" className="underline underline-offset-4">
                Security controls
              </Link>
              <Link href="/dpa" className="underline underline-offset-4">
                DPA overview
              </Link>
            </div>
          </div>
        </section>
      </main>
    </PublicShell>
  );
}
