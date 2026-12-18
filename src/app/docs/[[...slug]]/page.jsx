import {
  DocsPage,
  DocsBody,
  DocsDescription,
  DocsTitle,
  MarkdownCopyButton,
  ViewOptionsPopover,
} from "fumadocs-ui/layouts/docs/page";
import { createRelativeLink } from "fumadocs-ui/mdx";
import { notFound } from "next/navigation";

import { JsonLd } from "@/components/seo/json-ld";
import { getPageImageUrl, getPageMarkdownUrl, gitConfig, docsRoute } from "@/lib/docs-shared";
import { absoluteUrl, breadcrumbNode } from "@/lib/seo-helpers";
import { SITE_URL } from "@/lib/site-metadata";
import { source } from "@/lib/source";

import { getMDXComponents } from "../../../../mdx-components";

export function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata({ params }) {
  const { slug = [] } = await params;
  const page = source.getPage(slug);
  if (!page) return {};
  const isIntegration = page.slugs[0] === "integrations";
  const isEmbedGuide = page.data.title.startsWith("Add Waitlyze to ");
  const seoTitle = isIntegration
    ? isEmbedGuide
      ? `${page.data.title}: Waitlist Form Embed Guide | Waitlyze Docs`
      : `${page.data.title} Integration for Waitlist Workflows | Waitlyze Docs`
    : `${page.data.title}: Waitlyze ${page.slugs[0] === "api" ? "API" : "Product"} Guide | Docs`;
  const descriptionTail = isIntegration
    ? isEmbedGuide
      ? " Follow the platform-specific steps to add the form, publish your page, and confirm the signup flow works."
      : " Review setup requirements, configure the event or field mapping, and test the connection before launch."
    : page.slugs[0] === "api"
      ? " Review authentication, request fields, and response behavior before connecting your app to a Waitlyze waitlist."
      : " Follow the steps, review the available settings, and use the examples to manage this feature in your Waitlyze workspace.";
  const shortDescriptionTail = isIntegration
    ? " See setup, mapping, and testing steps."
    : page.slugs[0] === "api"
      ? page.data.description.length <= 106
        ? " Includes API endpoint, request, and response examples."
        : " See API setup examples."
      : " Includes setup steps and examples.";
  const selectedDescriptionTail =
    page.data.description.length + descriptionTail.length <= 160
      ? descriptionTail
      : shortDescriptionTail;
  const seoDescription =
    page.data.description.length < 120
      ? `${page.data.description}${selectedDescriptionTail}`
      : page.data.description;
  return {
    title: { absolute: seoTitle },
    description: seoDescription,
    alternates: {
      canonical: `${SITE_URL}${docsRoute}${page.slugs.length ? `/${page.slugs.join("/")}` : ""}`,
      types: {
        "text/markdown": [
          {
            url: `${docsRoute}${page.slugs.length ? `/${page.slugs.join("/")}` : ""}.md`,
            title: `${page.data.title} (Markdown)`,
          },
        ],
      },
    },
    openGraph: {
      type: "article",
      url: `${docsRoute}${page.slugs.length ? `/${page.slugs.join("/")}` : ""}`,
      title: seoTitle,
      description: seoDescription,
      images: [{ url: getPageImageUrl(page).url, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: seoTitle,
      description: seoDescription,
      images: [getPageImageUrl(page).url],
    },
  };
}

export default async function Page({ params }) {
  const { slug = [] } = await params;
  const page = source.getPage(slug);
  if (!page) notFound();
  const MDX = page.data.body;
  const markdownUrl = getPageMarkdownUrl(page).url;
  const pagePath = `${docsRoute}${page.slugs.length ? `/${page.slugs.join("/")}` : ""}`;
  return (
    <DocsPage toc={page.data.toc} full={page.data.full}>
      <JsonLd
        data={[
          {
            "@type": "TechArticle",
            headline: page.data.title,
            description: page.data.description,
            url: absoluteUrl(pagePath),
            image: absoluteUrl(getPageImageUrl(page).url),
            inLanguage: "en",
            isPartOf: { "@id": absoluteUrl("/#website") },
            publisher: { "@id": absoluteUrl("/#organization") },
          },
          breadcrumbNode([
            { name: "Home", path: "/" },
            { name: "Docs", path: docsRoute },
            ...(page.slugs.length ? [{ name: page.data.title, path: pagePath }] : []),
          ]),
        ]}
      />
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription className="mb-0">{page.data.description}</DocsDescription>
      <div className="flex flex-row items-center gap-2 border-b pb-6">
        <MarkdownCopyButton markdownUrl={markdownUrl} />
        <ViewOptionsPopover
          markdownUrl={markdownUrl}
          githubUrl={`https://github.com/${gitConfig.user}/${gitConfig.repo}/blob/${gitConfig.branch}/content/docs/${page.path}`}
        />
      </div>
      <DocsBody>
        <MDX components={getMDXComponents({ a: createRelativeLink(source, page) })} />
      </DocsBody>
      <a
        className="mt-6 text-sm underline underline-offset-4"
        href={`https://github.com/${gitConfig.user}/${gitConfig.repo}/edit/${gitConfig.branch}/content/docs/${page.path}`}
      >
        Suggest an edit on GitHub
      </a>
    </DocsPage>
  );
}
