import Link from "next/link";
import { notFound } from "next/navigation";

import PublicShell from "@/components/landing/public-shell";
import SignupButton from "@/components/landing/signup-button";
import { JsonLd } from "@/components/seo/json-ld";
import { SiteStructuredData } from "@/components/seo/structured-data";
import { getGlossaryTerm, GLOSSARY_TERMS } from "@/lib/glossary-data";
import { absoluteUrl, breadcrumbNode } from "@/lib/seo-helpers";

import "../../landing.css";

export const revalidate = 3600;

export function generateStaticParams() {
  return GLOSSARY_TERMS.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const item = getGlossaryTerm(slug);
  if (!item) return {};
  const path = `/glossary/${item.slug}`;
  const description =
    item.shortDefinition.length < 120
      ? `${item.shortDefinition} ${item.details}`.slice(0, 160).replace(/\s+\S*$/, "")
      : item.shortDefinition;
  const title = `What Is ${item.term}? Definition and Examples | Waitlyze Glossary`;
  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical: path,
      types: {
        "text/markdown": [{ url: `${path}.md`, title: `${item.term} Definition (Markdown)` }],
      },
    },
    openGraph: {
      type: "article",
      url: path,
      title,
      description,
      images: ["/opengraph-image"],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/opengraph-image"],
    },
  };
}

export default async function GlossaryDetailPage({ params }) {
  const { slug } = await params;
  const item = getGlossaryTerm(slug);
  if (!item) notFound();

  return (
    <PublicShell>
      <SiteStructuredData />
      <JsonLd
        data={[
          {
            "@type": "DefinedTerm",
            name: item.term,
            description: item.shortDefinition,
            url: absoluteUrl(`/glossary/${item.slug}`),
            inDefinedTermSet: absoluteUrl("/glossary"),
          },
          breadcrumbNode([
            { name: "Home", path: "/" },
            { name: "Glossary", path: "/glossary" },
            { name: item.term, path: `/glossary/${item.slug}` },
          ]),
        ]}
      />
      <main id="main-content" className="wl-landing wl-root">
        <section
          className="public-container pt-12 pb-12 md:pt-16"
          aria-labelledby="glossary-term-title"
        >
          <div className="wl-hero-copy max-w-3xl">
            <nav aria-label="Breadcrumb" className="mb-4 text-xs text-product-text-secondary">
              <Link href="/glossary" className="underline underline-offset-4">
                Glossary
              </Link>{" "}
              / <span>{item.term}</span>
            </nav>
            <p className="wl-eyebrow">DEFINED TERM</p>
            <h1
              id="glossary-term-title"
              className="mt-2 font-product-display text-4xl leading-tight tracking-tight text-balance sm:text-5xl"
            >
              {item.term}
            </h1>
            <p className="mt-4 text-lg leading-relaxed font-medium text-product-text-primary">
              {item.shortDefinition}
            </p>
            <div className="mt-6 grid gap-5 rounded-2xl border border-product-border-subtle bg-product-bg-surface p-6 text-sm leading-relaxed text-product-text-secondary">
              <div>
                <h2 className="m-0 font-product-display text-lg font-semibold text-product-text-primary">
                  How it works
                </h2>
                <p className="mt-2 mb-0">{item.details}</p>
              </div>
              <div>
                <h2 className="m-0 font-product-display text-lg font-semibold text-product-text-primary">
                  In Waitlyze
                </h2>
                <p className="mt-2 mb-0">{item.howWaitlyzeHelps}</p>
              </div>
              <div className="flex flex-wrap items-center gap-4 border-t border-product-border-subtle pt-4">
                <SignupButton>Try Waitlyze free</SignupButton>
                <Link
                  href={item.relatedHref}
                  className="font-medium text-product-text-primary underline underline-offset-4"
                >
                  Explore feature
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </PublicShell>
  );
}
