import Link from "next/link";
import { notFound } from "next/navigation";

import PublicShell from "@/components/landing/public-shell";
import SignupButton from "@/components/landing/signup-button";
import { SiteStructuredData } from "@/components/seo/structured-data";
import { FEATURES_LIST, getFeatureBySlug } from "@/lib/features-data";

import "../../landing.css";

export const revalidate = 3600;

export function generateStaticParams() {
  return FEATURES_LIST.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const feature = getFeatureBySlug(slug);
  if (!feature) return {};
  const path = `/features/${feature.slug}`;
  return {
    title: { absolute: `${feature.title} | Waitlyze Features` },
    description: feature.summary,
    alternates: {
      canonical: path,
      types: { "text/markdown": [{ url: `${path}.md`, title: `${feature.title} (Markdown)` }] },
    },
    openGraph: {
      type: "article",
      url: path,
      title: `${feature.title} | Waitlyze`,
      description: feature.summary,
      images: ["/opengraph-image"],
    },
    twitter: {
      card: "summary_large_image",
      title: `${feature.title} | Waitlyze`,
      description: feature.summary,
      images: ["/opengraph-image"],
    },
  };
}

export default async function FeatureDetailPage({ params }) {
  const { slug } = await params;
  const feature = getFeatureBySlug(slug);
  if (!feature) notFound();

  const related = FEATURES_LIST.filter((f) => f.slug !== feature.slug).slice(0, 4);
  const faqs = [
    [
      `Is ${feature.title} included on the Free plan?`,
      `Core Waitlyze capabilities—including 1 waitlist, 3 forms, all 18 field types, logic, and 500 visible responses per month (unlimited collection)—are available on Free. Pro ($15/mo or $119/yr) unlocks unlimited workspaces/projects, full response history, partial draft capture, 50 MB R2 uploads, and custom domains.`,
    ],
  ];

  return (
    <PublicShell>
      <SiteStructuredData faqs={faqs} />
      <main id="main-content" className="wl-landing wl-root">
        <section
          className="public-container pt-12 pb-10 md:pt-16"
          aria-labelledby="feat-detail-title"
        >
          <div className="wl-hero-copy">
            <nav aria-label="Breadcrumb" className="mb-4 text-xs text-product-text-secondary">
              <Link href="/features" className="underline underline-offset-4">
                Features
              </Link>{" "}
              / <span>{feature.title}</span>
            </nav>
            <p className="wl-eyebrow">{feature.eyebrow}</p>
            <h1
              id="feat-detail-title"
              className="max-w-3xl font-product-display text-4xl leading-tight tracking-tight text-balance sm:text-5xl"
            >
              {feature.title}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-product-text-secondary sm:text-lg">
              {feature.summary}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <SignupButton>Start free</SignupButton>
              <Link
                href={feature.relatedDoc}
                className="rounded-full border border-product-border-subtle bg-white px-5 py-2.5 text-sm font-medium text-product-text-primary transition hover:border-product-text-primary"
              >
                Read documentation
              </Link>
              <Link
                href={feature.relatedTool}
                className="text-sm font-medium text-product-text-primary underline underline-offset-4"
              >
                Try related tool
              </Link>
            </div>
          </div>
        </section>

        <section className="wl-section pt-0">
          <div className="mx-auto max-w-3xl rounded-2xl border border-product-border-subtle bg-product-bg-surface p-6 sm:p-8">
            <h2 className="m-0 font-product-display text-2xl tracking-tight">Key capabilities</h2>
            <ul className="mt-4 grid list-disc gap-3 pl-5 text-sm leading-relaxed text-product-text-secondary">
              {feature.highlights.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="wl-section pt-0">
          <div className="wl-section-heading">
            <p className="wl-eyebrow">EXPLORE MORE FEATURES</p>
            <h2>Connected capabilities across Waitlyze.</h2>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {related.map((item) => (
              <Link
                key={item.slug}
                href={`/features/${item.slug}`}
                className="rounded-xl border border-product-border-subtle bg-product-bg-surface p-5 no-underline transition hover:border-product-text-primary"
              >
                <p className="m-0 text-xs font-semibold tracking-wider text-product-text-secondary uppercase">
                  {item.eyebrow}
                </p>
                <h3 className="mt-1.5 mb-1 font-product-display text-lg text-product-text-primary">
                  {item.title}
                </h3>
                <p className="m-0 text-xs text-product-text-secondary">{item.summary}</p>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </PublicShell>
  );
}
