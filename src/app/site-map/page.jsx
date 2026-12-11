import Link from "next/link";

import PublicShell from "@/components/landing/public-shell";
import { JsonLd } from "@/components/seo/json-ld";
import { getPosts, getTags, MIN_INDEXABLE_TAG_POSTS } from "@/lib/blog-source";
import { competitors } from "@/lib/comparison-data";
import { FEATURES_LIST } from "@/lib/features-data";
import { GLOSSARY_TERMS } from "@/lib/glossary-data";
import { SITE_URL } from "@/lib/site-metadata";
import { source } from "@/lib/source";
import { TEMPLATE_IDS } from "@/lib/templates/gallery.mjs";
import { listTools } from "@/lib/tools/registry.mjs";
import { USE_CASES } from "@/lib/use-cases-data";

import "../landing.css";

export const metadata = {
  title: "Site map",
  description:
    "Browse Waitlyze product pages, free tools, templates, comparisons, guides, and documentation from one directory.",
  alternates: { canonical: "/site-map" },
};

const mainPages = [
  ["Home", "/"],
  ["Form builder", "/form-builder"],
  ["Waitlist software", "/waitlist-software"],
  ["Interactive demo", "/demo"],
  ["Features", "/features"],
  ["Pricing", "/pricing"],
  ["About", "/about"],
  ["Templates", "/templates"],
  ["Free tools", "/tools"],
  ["Use cases", "/use-cases"],
  ["Glossary", "/glossary"],
  ["Blog", "/blog"],
  ["Developer docs", "/docs"],
  ["Alternatives", "/alternatives"],
  ["Compare waitlist tools", "/compare"],
  ["Compare form builders", "/compare/forms"],
];

const companyPages = [
  ["Security", "/security"],
  ["DPA overview", "/dpa"],
  ["Subprocessors", "/subprocessors"],
  ["Support", "/support"],
  ["Privacy policy", "/privacy"],
  ["Terms of service", "/terms"],
  ["Refund policy", "/refund-policy"],
  ["RSS feed", "/rss.xml"],
  ["LLMs context", "/llms.txt"],
  ["AI agent instructions", "/agent-instructions.md"],
  ["OpenAPI specification", "/openapi.json"],
  ["XML sitemap", "/sitemap.xml"],
];

function titleFromSlug(slug) {
  return slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function LinkGroup({ title, items }) {
  return (
    <section aria-labelledby={`${title.toLowerCase().replaceAll(" ", "-")}-heading`}>
      <h2
        id={`${title.toLowerCase().replaceAll(" ", "-")}-heading`}
        className="font-product-display text-2xl font-semibold tracking-tight"
      >
        {title}
      </h2>
      <ul className="mt-5 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
        {items.map(([label, href]) => (
          <li key={href}>
            <Link
              href={href}
              className="text-product-text-primary underline decoration-product-border-subtle underline-offset-4 hover:decoration-product-text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function SiteMapPage() {
  const groups = [
    ["Main pages", mainPages],
    ["Feature deep-dives", FEATURES_LIST.map((f) => [f.title, `/features/${f.slug}`])],
    ["Use cases", USE_CASES.map((u) => [u.title, `/use-cases/${u.slug}`])],
    ["Glossary", GLOSSARY_TERMS.map((g) => [g.term, `/glossary/${g.slug}`])],
    ["Free tools", listTools().map((tool) => [tool.shortTitle || tool.title, tool.path])],
    ["Templates", TEMPLATE_IDS.map((id) => [`${titleFromSlug(id)} template`, `/templates/${id}`])],
    [
      "Alternatives",
      competitors.map(({ name, slug }) => [`Waitlyze vs ${name}`, `/alternatives/${slug}`]),
    ],
    ["Guides", getPosts().map((post) => [post.data.title, post.url])],
    [
      "Blog topics",
      getTags()
        .filter((tag) => tag.count >= MIN_INDEXABLE_TAG_POSTS)
        .map((tag) => [`${tag.name} guides`, `/blog/tag/${tag.slug}`]),
    ],
    ["Documentation", source.getPages().map((page) => [page.data.title, page.url])],
    ["Company and discovery", companyPages],
  ];
  const allItems = groups.flatMap(([, items]) => items);

  return (
    <PublicShell>
      <JsonLd
        data={{
          "@type": "CollectionPage",
          name: "Waitlyze site map",
          url: `${SITE_URL}/site-map`,
          mainEntity: {
            "@type": "ItemList",
            itemListElement: allItems.map(([name, path], index) => ({
              "@type": "ListItem",
              position: index + 1,
              name,
              url: `${SITE_URL}${path}`,
            })),
          },
        }}
      />
      <main id="main-content" className="mx-auto w-full max-w-[1120px] px-5 py-16 sm:px-6 lg:py-24">
        <header className="max-w-3xl">
          <p className="wl-eyebrow">SITE MAP</p>
          <h1 className="mt-4 font-product-display text-5xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-6xl">
            Find every public Waitlyze resource.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-product-text-secondary">
            Browse product pages, free tools, templates, comparisons, launch guides, and
            documentation from one directory.
          </p>
        </header>

        <div className="mt-16 grid gap-14">
          {groups.map(([title, items]) => (
            <LinkGroup key={title} title={title} items={items} />
          ))}
        </div>
      </main>
    </PublicShell>
  );
}
