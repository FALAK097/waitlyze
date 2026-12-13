import Link from "next/link";

import FinalCta from "@/components/landing/final-cta";
import PublicShell from "@/components/landing/public-shell";
import SignupButton from "@/components/landing/signup-button";
import TemplatePreview from "@/components/landing/template-preview";
import { JsonLd } from "@/components/seo/json-ld";
import { TemplatesFilterShell } from "@/components/templates/templates-filter-shell";
import { UseTemplateButton } from "@/components/templates/use-template-button";
import { TemplateFinderWidget } from "@/components/tools/widgets/template-finder-widget";
import { Badge } from "@/components/ui/badge";
import { absoluteUrl, breadcrumbNode } from "@/lib/seo-helpers";
import { listTemplates } from "@/lib/templates/catalog.mjs";
import { TEMPLATE_COUNTS, getGalleryMeta, isFormTemplateId } from "@/lib/templates/gallery.mjs";

export const metadata = {
  title: {
    absolute: `Free Waitlist & Form Templates (${TEMPLATE_COUNTS.total} Starters) | Waitlyze`,
  },
  description: `Browse ${TEMPLATE_COUNTS.waitlists} waitlist and ${TEMPLATE_COUNTS.forms} form templates and blank starters for launches, surveys, support, applications and client intake.`,
  alternates: {
    canonical: "/templates",
    types: {
      "text/markdown": [{ url: "/templates.md", title: "Waitlist & Form Templates (Markdown)" }],
    },
  },
  openGraph: {
    type: "website",
    url: "/templates",
    title: `Free Waitlist & Form Templates (${TEMPLATE_COUNTS.total} Starters) | Waitlyze`,
    description:
      "Free waitlist and form templates for launches, surveys, applications and everyday requests.",
    images: ["/opengraph-image"],
  },
  twitter: {
    card: "summary_large_image",
    title: `Free Waitlist & Form Templates (${TEMPLATE_COUNTS.total} Starters) | Waitlyze`,
    description:
      "Free waitlist and form templates for launches, surveys, applications and everyday requests.",
    images: ["/opengraph-image"],
  },
};

const containerClasses = "mx-auto w-full max-w-7xl px-4 sm:px-5 md:px-8 lg:px-12";
const eyebrowClasses =
  "flex items-center gap-2 text-micro font-semibold tracking-widest text-product-text-secondary uppercase";

function TemplateCard({ template }) {
  const meta = getGalleryMeta(template.id);
  const blockCount = template.snapshot.sections.filter((section) => section.visible).length;
  const isForm = template.kind === "FORM" || isFormTemplateId(template.id);
  const kind = isForm ? "FORM" : "WAITLIST";
  const questionCount = Array.isArray(template.snapshot.form?.customFields)
    ? template.snapshot.form.customFields.length
    : 0;

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-product-border-subtle bg-product-bg-surface">
      <Link
        prefetch={false}
        href={`/templates/${template.id}`}
        aria-label={`${template.name} template details`}
        className="block p-3 pb-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
      >
        <TemplatePreview template={template} />
      </Link>
      <div className="flex flex-1 flex-col gap-1 p-4 pt-3">
        <div className="flex items-center justify-between gap-2">
          <p className="m-0 text-micro font-semibold tracking-widest text-product-text-secondary uppercase">
            {template.category}
          </p>
          <Badge variant="outline">{isForm ? "Form" : "Waitlist"}</Badge>
        </div>
        <h2 className="font-product-display text-section leading-snug font-semibold tracking-tight">
          <Link
            prefetch={false}
            href={`/templates/${template.id}`}
            className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
          >
            {template.name}
          </Link>
        </h2>
        <p className="text-sm text-product-text-secondary">{template.description}</p>
        {meta && (
          <p className="text-sm text-product-text-secondary">Best for: {meta.bestFor.join(", ")}</p>
        )}
        <p className="text-micro text-product-text-secondary">
          {isForm
            ? `${questionCount} questions · ${template.snapshot.form?.presentationMode || "classic"} mode`
            : `${blockCount} sections`}
        </p>
        <div className="mt-auto flex flex-wrap gap-2 pt-3">
          <UseTemplateButton
            templateId={template.id}
            templateName={template.name}
            kind={kind}
            className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-md bg-product-text-primary px-4 py-2 text-caption font-semibold text-product-bg-page focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
          >
            Use this template free
          </UseTemplateButton>
          <Link
            prefetch={false}
            href={`/templates/${template.id}`}
            className="inline-flex min-h-10 items-center justify-center rounded-md border border-product-border-subtle px-4 py-2 text-caption font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
          >
            Preview
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function TemplatesPage() {
  const templates = listTemplates();
  const formTemplates = templates.filter((t) => t.kind === "FORM" || isFormTemplateId(t.id));
  const waitlistTemplates = templates.filter((t) => !(t.kind === "FORM" || isFormTemplateId(t.id)));
  return (
    <PublicShell>
      <JsonLd
        data={[
          {
            "@type": "CollectionPage",
            name: "Waitlist and form templates",
            url: absoluteUrl("/templates"),
            mainEntity: {
              "@type": "ItemList",
              itemListElement: templates.map((template, index) => ({
                "@type": "ListItem",
                position: index + 1,
                name: template.name,
                url: absoluteUrl(`/templates/${template.id}`),
              })),
            },
          },
          breadcrumbNode([
            { name: "Home", path: "/" },
            { name: "Templates", path: "/templates" },
          ]),
        ]}
      />
      <main id="main-content" className="scroll-mt-28">
        <section
          className={`${containerClasses} pt-14 pb-10 md:pt-18`}
          aria-labelledby="templates-title"
        >
          <p className={eyebrowClasses}>
            <span className="inline-block size-1.5 shrink-0 rounded-full bg-product-accent-solid" />{" "}
            Templates
          </p>
          <h1
            id="templates-title"
            className="mt-5 max-w-3xl font-product-display text-5xl leading-tight font-medium tracking-tighter text-balance lg:text-6xl"
          >
            Start with the right questions.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-normal text-product-text-secondary">
            {TEMPLATE_COUNTS.waitlists} waitlist and {TEMPLATE_COUNTS.forms} form templates and
            blank starters. Collect feedback, register attendees, qualify leads or grow an audience.
          </p>
          <div className="mt-8">
            <SignupButton>Browse templates, then create free</SignupButton>
          </div>
        </section>
        <section className={`${containerClasses} pb-18`} aria-label="Template gallery">
          <TemplateFinderWidget
            templates={templates}
            mode="compact"
            entrySurface="templates_gallery"
          />
          <TemplatesFilterShell
            totalCount={templates.length}
            waitlistCount={waitlistTemplates.length}
            formCount={formTemplates.length}
            waitlistSection={
              <div className="grid gap-4">
                <h2 className="m-0 font-product-display text-2xl font-semibold tracking-tight">
                  Waitlist Templates ({waitlistTemplates.length})
                </h2>
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {waitlistTemplates.map((template) => (
                    <TemplateCard key={template.id} template={template} />
                  ))}
                </div>
              </div>
            }
            formSection={
              <div className="grid gap-4">
                <h2 className="m-0 font-product-display text-2xl font-semibold tracking-tight">
                  Form & Survey Templates ({formTemplates.length})
                </h2>
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {formTemplates.map((template) => (
                    <TemplateCard key={template.id} template={template} />
                  ))}
                </div>
              </div>
            }
          />
        </section>
        <div className={`${containerClasses} pb-18`}>
          <FinalCta />
        </div>
      </main>
    </PublicShell>
  );
}
