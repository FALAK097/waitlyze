import FinalCta from "@/components/landing/final-cta";
import PublicShell from "@/components/landing/public-shell";
import { JsonLd } from "@/components/seo/json-ld";
import { ToolsHubDirectory } from "@/components/tools/tools-hub-directory";
import { absoluteUrl, breadcrumbNode } from "@/lib/seo-helpers";
import { listTools, TOOL_CATEGORIES } from "@/lib/tools/registry.mjs";
import { cn } from "@/lib/utils";

const toolCount = listTools().length;
const toolsTitle = `${toolCount} Free Form & Waitlist Tools | Waitlyze`;

export const metadata = {
  title: { absolute: toolsTitle },
  description: `${toolCount} free, no-account tools for founders and teams: calculate Typeform/Jotform cost savings, compute Net Promoter Score, grade form conversion, model K-factor, and audit launch pages.`,
  alternates: {
    canonical: "/tools",
    types: {
      "text/markdown": [{ url: "/tools.md", title: "Waitlyze Free Tools (Markdown)" }],
    },
  },
  openGraph: {
    type: "website",
    url: "/tools",
    title: toolsTitle,
    description:
      "Audits, calculators, and copy builders for conversational forms and pre-launch waitlists. No account required.",
    images: [{ url: "/og/tools", width: 1200, height: 630, alt: "Waitlyze Free Tools" }],
  },
  twitter: {
    card: "summary_large_image",
    title: toolsTitle,
    description: `${toolCount} free no-login calculators, form graders, copy builders, and DNS/health diagnostics.`,
    images: ["/og/tools"],
  },
};

const CONTAINER = "public-container";

export default function LaunchLabHubPage() {
  const allTools = listTools();

  return (
    <PublicShell>
      <JsonLd
        data={[
          {
            "@type": "CollectionPage",
            name: toolsTitle,
            url: absoluteUrl("/tools"),
            description: `${toolCount} free, no-account form and waitlist tools for grading pages, comparing costs, modeling growth, and writing copy.`,
            mainEntity: {
              "@type": "ItemList",
              itemListElement: allTools.map((tool, index) => ({
                "@type": "ListItem",
                position: index + 1,
                name: tool.title,
                url: absoluteUrl(tool.path),
              })),
            },
          },
          breadcrumbNode([
            { name: "Home", path: "/" },
            { name: "Free tools", path: "/tools" },
          ]),
        ]}
      />

      <main id="main-content" className="scroll-mt-24">
        <section className={cn(CONTAINER, `pt-12 pb-8 md:pt-16`)} aria-labelledby="tools-hub-title">
          <div className="max-w-2xl">
            <h1
              id="tools-hub-title"
              className="font-product-display text-4xl leading-[1.08] font-semibold tracking-tight text-balance text-product-text-primary sm:text-5xl"
            >
              {allTools.length} free form & waitlist tools.
            </h1>
            <p className="mt-3 text-base leading-relaxed text-pretty text-product-text-secondary sm:text-lg">
              Audits, cost calculators, NPS graders, and copy builders for forms and launches. No
              account required.
            </p>
          </div>
        </section>

        <div className={cn(CONTAINER, `pb-18`)}>
          <ToolsHubDirectory
            categories={TOOL_CATEGORIES}
            tools={allTools.map((t) => ({
              slug: t.slug,
              path: t.path,
              title: t.title,
              shortTitle: t.shortTitle,
              category: t.category,
              targetJob: t.targetJob,
            }))}
          />
        </div>

        <div className={cn(CONTAINER, `pb-18`)}>
          <FinalCta />
        </div>
      </main>
    </PublicShell>
  );
}
