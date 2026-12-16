import Link from "next/link";
import { notFound } from "next/navigation";

import PublicShell from "@/components/landing/public-shell";
import SignupButton from "@/components/landing/signup-button";
import { SiteStructuredData } from "@/components/seo/structured-data";
import { UseTemplateButton } from "@/components/templates/use-template-button";
import { Badge } from "@/components/ui/badge";
import { getUseCaseBySlug, USE_CASES } from "@/lib/use-cases-data";

import "../../landing.css";

export const revalidate = 3600;

export function generateStaticParams() {
  return USE_CASES.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const item = getUseCaseBySlug(slug);
  if (!item) return {};
  const path = `/use-cases/${item.slug}`;
  return {
    title: { absolute: `${item.title} | Waitlyze Use Cases` },
    description: item.summary,
    alternates: {
      canonical: path,
      types: { "text/markdown": [{ url: `${path}.md`, title: `${item.title} (Markdown)` }] },
    },
    openGraph: {
      type: "article",
      url: path,
      title: `${item.title} | Waitlyze`,
      description: item.summary,
      images: ["/opengraph-image"],
    },
    twitter: {
      card: "summary_large_image",
      title: `${item.title} | Waitlyze`,
      description: item.summary,
      images: ["/opengraph-image"],
    },
  };
}

export default async function UseCaseDetailPage({ params }) {
  const { slug } = await params;
  const item = getUseCaseBySlug(slug);
  if (!item) notFound();

  const faqs = [
    [
      `Can I run ${item.title} on the Free plan?`,
      "Yes. Waitlyze Free includes 1 waitlist and 3 forms per workspace, all 18 question types, conditional logic, embeds, and 500 visible responses per month with unlimited response collection.",
    ],
  ];

  return (
    <PublicShell>
      <SiteStructuredData faqs={faqs} />
      <main id="main-content" className="wl-landing wl-root">
        <section className="public-container pt-12 pb-8 md:pt-16" aria-labelledby="uc-detail-title">
          <div className="wl-hero-copy">
            <nav aria-label="Breadcrumb" className="mb-4 text-xs text-product-text-secondary">
              <Link href="/use-cases" className="underline underline-offset-4">
                Use cases
              </Link>{" "}
              / <span>{item.title}</span>
            </nav>
            <div className="flex flex-wrap items-center gap-2">
              <p className="wl-eyebrow m-0">{item.eyebrow}</p>
              <Badge variant="outline">{item.recommendedMode}</Badge>
            </div>
            <h1
              id="uc-detail-title"
              className="mt-3 max-w-3xl font-product-display text-4xl leading-tight tracking-tight text-balance sm:text-5xl"
            >
              {item.title}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-product-text-secondary sm:text-lg">
              {item.summary}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <UseTemplateButton
                templateId={item.templateId}
                templateName={item.title}
                kind={item.kind}
                className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border border-product-text-primary bg-product-accent-solid px-6 py-2.5 text-sm font-semibold text-product-accent-label hover:bg-product-accent-hover"
              >
                Use starter template free
              </UseTemplateButton>
              <SignupButton>Start from scratch</SignupButton>
            </div>
          </div>
        </section>

        <section className="wl-section pt-0">
          <div className="mx-auto max-w-3xl rounded-2xl border border-product-border-subtle bg-product-bg-surface p-6 sm:p-8">
            <h2 className="m-0 font-product-display text-2xl tracking-tight">
              How teams configure it
            </h2>
            <ul className="mt-4 grid list-disc gap-3 pl-5 text-sm leading-relaxed text-product-text-secondary">
              {item.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
            {item.decisionGuide ? (
              <div className="mt-6 border-t border-product-border-subtle pt-6">
                <h2 className="m-0 font-product-display text-xl tracking-tight">
                  {item.decisionGuide.heading}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-product-text-secondary">
                  {item.decisionGuide.intro}
                </p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {item.decisionGuide.options.map((option) => (
                    <div
                      key={option.label}
                      className="bg-product-bg-canvas rounded-xl border border-product-border-subtle p-4"
                    >
                      <h3 className="m-0 text-sm font-semibold text-product-text-primary">
                        {option.label}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-product-text-secondary">
                        {option.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
            <div className="mt-6 flex flex-wrap gap-4 border-t border-product-border-subtle pt-4 text-sm">
              {item.relatedLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="font-medium text-product-text-primary underline underline-offset-4"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
    </PublicShell>
  );
}
