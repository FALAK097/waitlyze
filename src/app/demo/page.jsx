import Link from "next/link";

import WaitlistDemo from "@/components/demo/waitlist-demo";
import PublicShell from "@/components/landing/public-shell";
import { JsonLd } from "@/components/seo/json-ld";
import { REFERRAL_POINTS, SIGNUP_POINTS } from "@/lib/referrals/points.mjs";
import { absoluteUrl, breadcrumbNode } from "@/lib/seo-helpers";

import "../landing.css";

const title = "Waitlist Software Demo | Try Waitlyze Referrals and Embeds";
const description =
  "Join a sample launch, confirm a signup, move up the referral queue and inspect embed, API and MCP examples. No account or real email needed.";

export const metadata = {
  title: { absolute: title },
  description,
  alternates: {
    canonical: "/demo",
    types: { "text/markdown": [{ url: "/demo.md", title: "Waitlist demo (Markdown)" }] },
  },
  openGraph: { title, description, url: "/demo", images: ["/opengraph-image"] },
};

export default function DemoPage() {
  return (
    <PublicShell>
      <JsonLd
        data={[
          {
            "@type": "SoftwareApplication",
            name: "Waitlyze waitlist demo",
            description,
            url: absoluteUrl("/demo"),
            applicationCategory: "BusinessApplication",
            operatingSystem: "Web",
            isAccessibleForFree: true,
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          },
          breadcrumbNode([
            { name: "Home", path: "/" },
            { name: "Demo", path: "/demo" },
          ]),
        ]}
      />
      <main id="main-content" className="mx-auto max-w-5xl px-4 py-7 sm:px-8 sm:py-11">
        <p className="text-xs font-semibold tracking-widest text-product-success-text uppercase">
          Interactive demo
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-5xl">
          Try a referral waitlist
        </h1>
        <p className="mt-3 max-w-3xl text-sm text-product-text-secondary sm:text-base">
          Join with sample details, confirm your email and move up the queue. No account or real
          email needed.
        </p>
        <WaitlistDemo initialPoints={SIGNUP_POINTS} referralPoints={REFERRAL_POINTS} />
        <div className="mt-6 flex flex-wrap items-center justify-center gap-5 text-sm">
          <Link
            href="/templates"
            className="rounded-full bg-product-text-primary px-6 py-3 font-semibold text-product-bg-surface"
          >
            Start from a template →
          </Link>
          <Link className="underline underline-offset-4" href="/docs/referrals">
            How referrals work
          </Link>
        </div>
      </main>
    </PublicShell>
  );
}
