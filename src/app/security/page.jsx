import Link from "next/link";

import PublicShell from "@/components/landing/public-shell";
import { SiteStructuredData } from "@/components/seo/structured-data";

import "../landing.css";

export const revalidate = 3600;

export const metadata = {
  title: { absolute: "Security & Architecture | Waitlyze" },
  description:
    "How Waitlyze protects waitlist and form submissions: TLS transport encryption, Cloudflare edge isolation, Turnstile verification, R2 upload filtering, hashed credentials, and open-source transparency.",
  alternates: {
    canonical: "/security",
    types: { "text/markdown": [{ url: "/security.md", title: "Waitlyze Security (Markdown)" }] },
  },
  openGraph: {
    type: "website",
    url: "/security",
    title: "Security & Architecture | Waitlyze",
    description:
      "Technical controls protecting Waitlyze workspaces, respondent submissions, and API credentials.",
    images: ["/opengraph-image"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Security & Architecture | Waitlyze",
    description:
      "Technical controls protecting Waitlyze workspaces, respondent submissions, and API credentials.",
    images: ["/opengraph-image"],
  },
};

const controls = [
  {
    title: "Edge execution & database isolation",
    body: "Waitlyze runs on Cloudflare Workers and Cloudflare D1 over HTTPS/TLS. Every dashboard and API request enforces workspace-scoped role permissions (OWNER, ADMIN, MEMBER) before reading or modifying data.",
  },
  {
    title: "Hashed API keys & resume tokens",
    body: "Scoped API keys (wl2_...) and partial submission resume tokens are hashed via SHA-256 before database storage; raw secrets are never retrievable after initial creation.",
  },
  {
    title: "Safe file uploads on Cloudflare R2",
    body: "Public form uploads validate MIME allowlists (blocking executable scripts and active SVG/HTML payloads), enforce size ceilings (10 MB Free / 50 MB Pro), and serve attachments with explicit Content-Disposition download headers.",
  },
  {
    title: "Bot protection & webhook verification",
    body: "Per-project Cloudflare Turnstile checks verify tokens server-side, rate limits mitigate abuse, and outbound webhooks are HMAC-SHA256 signed so receivers can verify authenticity.",
  },
  {
    title: "Signed URLs & CSV formula protection",
    body: "Redirect targets, custom link URLs, and CSV exports are strictly validated and neutralized against open-redirect schemes and spreadsheet formula injection.",
  },
  {
    title: "Open-source inspection & disclosure",
    body: "Our source code is inspectable on GitHub. Report security concerns directly to support@waitlyze.com for prompt triage.",
  },
];

export default function SecurityPage() {
  return (
    <PublicShell>
      <SiteStructuredData />
      <main id="main-content" className="wl-landing wl-root">
        <section className="px-5 pt-12 pb-6 md:pt-16" aria-labelledby="sec-title">
          <div className="wl-hero-copy">
            <p className="wl-eyebrow">SECURITY OVERVIEW</p>
            <h1
              id="sec-title"
              className="max-w-3xl font-product-display text-4xl leading-tight tracking-tight text-balance sm:text-5xl"
            >
              Practical security built in the open.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-product-text-secondary sm:text-lg">
              Waitlyze states only verifiable technical controls implemented in our production
              code—no inflated compliance badges or ambiguous checklists.
            </p>
          </div>
        </section>

        <section className="wl-section pt-4">
          <div className="grid gap-5 md:grid-cols-2">
            {controls.map((item) => (
              <article
                key={item.title}
                className="rounded-2xl border border-product-border-subtle bg-product-bg-surface p-6"
              >
                <h2 className="m-0 font-product-display text-xl font-semibold">{item.title}</h2>
                <p className="mt-2.5 mb-0 text-sm leading-relaxed text-product-text-secondary">
                  {item.body}
                </p>
              </article>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap gap-6 text-sm">
            <Link href="/subprocessors" className="underline underline-offset-4">
              View subprocessors
            </Link>
            <Link href="/dpa" className="underline underline-offset-4">
              Read Data Processing Addendum overview
            </Link>
            <Link href="/privacy" className="underline underline-offset-4">
              Privacy Policy
            </Link>
          </div>
        </section>
      </main>
    </PublicShell>
  );
}
