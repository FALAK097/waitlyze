import DemoSandbox from "@/components/demo/demo-sandbox";
import PublicShell from "@/components/landing/public-shell";
import SignupButton from "@/components/landing/signup-button";
import { SiteStructuredData } from "@/components/seo/structured-data";

import "../landing.css";

export const revalidate = 3600;

export const metadata = {
  title: { absolute: "Interactive Demo: Try Forms, Waitlists & Logic Live | Waitlyze" },
  description:
    "Test Waitlyze without signing up: explore Typeform-style conversational forms, multi-step intake, viral referral waitlists, live conditional logic, and Form Insights.",
  alternates: {
    canonical: "/demo",
    types: {
      "text/markdown": [{ url: "/demo.md", title: "Waitlyze Interactive Demo (Markdown)" }],
    },
  },
  openGraph: {
    type: "website",
    url: "/demo",
    title: "Interactive Product Demo | Waitlyze",
    description:
      "Click through Waitlyze's conversational form builder, conditional logic evaluator, viral waitlist, and response insights.",
    images: ["/opengraph-image"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Interactive Product Demo | Waitlyze",
    description:
      "Click through Waitlyze's conversational form builder, conditional logic evaluator, viral waitlist, and response insights.",
    images: ["/opengraph-image"],
  },
};

export default function DemoPage() {
  return (
    <PublicShell>
      <SiteStructuredData />
      <main id="main-content" className="wl-landing wl-root">
        <section className="px-5 pt-12 pb-6 md:pt-16" aria-labelledby="demo-hero-title">
          <div className="wl-hero-copy">
            <p className="wl-eyebrow">NO ACCOUNT REQUIRED</p>
            <h1
              id="demo-hero-title"
              className="max-w-3xl font-product-display text-4xl leading-tight tracking-tight text-balance sm:text-5xl"
            >
              Try Waitlyze’s forms, waitlists, and logic engine right here.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-product-text-secondary sm:text-lg">
              Click through all five surfaces below—conversational questions, multi-step flows,
              referral waitlists, real-time scoring rules, and respondent insights.
            </p>
          </div>
        </section>

        <section className="px-5 pb-14">
          <DemoSandbox />
          <div className="mt-8 flex justify-center">
            <SignupButton>Create your free workspace</SignupButton>
          </div>
        </section>
      </main>
    </PublicShell>
  );
}
