import Link from "next/link";
import { notFound } from "next/navigation";

import PublicShell from "@/components/landing/public-shell";
import { UseTemplateButton } from "@/components/templates/use-template-button";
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

  return (
    <PublicShell>
      <main id="main-content" className="wl-landing wl-root">
        <article className="public-container py-10">
          <Link href="/use-cases" className="text-sm underline underline-offset-4">
            ← All use cases
          </Link>
          <header className="my-8 grid items-center gap-8 lg:grid-cols-[3fr_2fr]">
            <div>
              <p className="wl-eyebrow">{item.group}</p>
              <h1 className="my-5 font-product-display text-4xl tracking-tight text-balance sm:text-6xl">
                {item.title}
              </h1>
              <p className="max-w-xl text-lg text-product-text-secondary">{item.summary}</p>
            </div>
            <aside className="rounded-2xl bg-product-bg-inset p-8">
              <h2 className="wl-eyebrow">In practice</h2>
              <p className="mt-4 text-lg leading-relaxed">{item.example}</p>
            </aside>
          </header>
          <div className="grid gap-10 border-t border-product-border-subtle py-10 lg:grid-cols-[3fr_2fr]">
            <section>
              <h2 className="font-product-display text-3xl tracking-tight">How to set it up</h2>
              <ol>
                {item.bullets.map((step, i) => (
                  <li className="mt-6 flex gap-4 leading-relaxed" key={step}>
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-product-bg-inset text-sm">
                      {i + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
            </section>
            <aside className="lg:px-8">
              <h2 className="font-product-display text-2xl">What to measure</h2>
              <p className="my-4 leading-relaxed text-product-text-secondary">{item.measure}</p>
              <UseTemplateButton
                kind={item.kind}
                templateId={item.templateId}
                className="my-4 rounded-full border bg-product-accent-solid px-5 py-3 font-semibold text-product-accent-label"
              >
                Create this {item.kind === "FORM" ? "form" : "waitlist"} →
              </UseTemplateButton>
              <div className="flex flex-wrap gap-5 text-sm">
                {item.relatedLinks.map((link) => (
                  <Link key={link.href} href={link.href} className="underline underline-offset-4">
                    {link.label}
                  </Link>
                ))}
              </div>
            </aside>
          </div>
          <nav
            aria-label="Related guides"
            className="flex flex-wrap gap-6 border-t border-product-border-subtle pt-6"
          >
            {USE_CASES.filter((other) => other.group === item.group && other !== item).map(
              (other) => (
                <Link key={other.slug} href={"/use-cases/" + other.slug}>
                  {other.title} →
                </Link>
              ),
            )}
          </nav>
        </article>
      </main>
    </PublicShell>
  );
}
