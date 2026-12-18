import Link from "next/link";
import { notFound } from "next/navigation";

import { SignupForm } from "@/app/(forms)/w/[slug]/signup-form";
import PublicShell from "@/components/landing/public-shell";
import SignupButton from "@/components/landing/signup-button";
import { WaitlistPageContent } from "@/components/product/waitlist-page-content";
import { JsonLd } from "@/components/seo/json-ld";
import { UseTemplateButton } from "@/components/templates/use-template-button";
import { absoluteUrl, breadcrumbNode } from "@/lib/seo-helpers";
import { listTemplates } from "@/lib/templates/catalog.mjs";
import {
  TEMPLATE_IDS,
  getGalleryMeta,
  isFormTemplateId,
  isTemplateId,
} from "@/lib/templates/gallery.mjs";
import { cn } from "@/lib/utils";

export function generateStaticParams() {
  return TEMPLATE_IDS.map((id) => ({ id }));
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  if (!isTemplateId(id)) return { title: "Template not found" };
  const meta = getGalleryMeta(id);
  const title = `${meta.seoTitle} | Waitlyze`;
  return {
    title: { absolute: title },
    description: meta.seoDescription,
    alternates: {
      canonical: `/templates/${id}`,
      types: {
        "text/markdown": [{ url: `/templates/${id}.md`, title: `${meta.seoTitle} (Markdown)` }],
      },
    },
    openGraph: {
      type: "website",
      url: `/templates/${id}`,
      title,
      description: meta.seoDescription,
      images: ["/opengraph-image"],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: meta.seoDescription,
      images: ["/opengraph-image"],
    },
  };
}

const containerClasses = "public-container";
const eyebrowClasses =
  "flex items-center gap-2 text-micro font-semibold tracking-widest text-product-text-secondary uppercase";

const templateGuides = {
  "form-research-survey": ["pre-launch-survey-questions", "Choose a question for your next launch"],
  "form-launch-quiz": ["validate-startup-idea-with-waitlist", "Plan a validation experiment"],
  "form-beta-application": ["choose-beta-testers", "Choose testers from your waitlist"],
  "form-beta-feedback": [
    "beta-tester-feedback-questions",
    "Turn first-session feedback into fixes",
  ],
  "form-product-market-fit": [
    "product-market-fit-survey-results",
    "Interpret a small survey sample",
  ],
  "form-nps-feedback": ["product-market-fit-survey-results", "Interpret a small survey sample"],
};

const templateGuidance = {
  "form-launch-quiz": {
    heading: "How to customize the score",
    body: "A Yes adds one point. Not yet adds zero. Preview each outcome before publishing. When you rename an answer, update its matching rule too.",
    items: [
      { label: "0 or 1 point", detail: "Send early teams to a discovery conversation." },
      { label: "2 points", detail: "Recommend a rehearsal to close the remaining gap." },
      {
        label: "3 points",
        detail: "Suggest a small pilot. This example measures preparation, not commercial demand.",
        href: "/docs/form-logic",
        linkLabel: "Edit scoring rules and endings",
      },
    ],
  },
  "form-customer-feedback": {
    heading: "General feedback vs bug report vs feature request",
    body: "Use this form for broad sentiment after onboarding, support, or a purchase. Route actionable defects and product ideas into dedicated intake forms so your team gets reproducible steps instead of one-line comments.",
    items: [
      {
        label: "General feedback (stay here)",
        detail:
          "Example: “Setup took longer than expected, and the pricing page didn’t clarify team seats.”",
      },
      {
        label: "Bug report",
        detail:
          "Example: “Clicking Export CSV on Safari returns a blank file.” Collect URL, expected behavior, and steps to reproduce.",
        href: "/templates/form-bug-report",
        linkLabel: "Open Bug report template",
      },
      {
        label: "Feature request",
        detail:
          "Example: “We need weekly Slack digests for new signups.” Capture the underlying workflow and frequency.",
        href: "/templates/form-feature-request",
        linkLabel: "Open Feature request template",
      },
    ],
  },
  "form-nps-feedback": {
    heading: "How to calculate and read your NPS score",
    body: "Net Promoter Score subtracts the share of Detractors (0–6) from Promoters (9–10). Passives (7–8) count in total responses but not in the numerator. For example, 12 Promoters (60%), 5 Passives (25%), and 3 Detractors (15%) give an NPS of +45 (60% − 15%), with a ±32.4 point 95% confidence interval on 20 responses.",
    items: [
      {
        label: "Check statistical confidence",
        detail:
          "Plug your Promoter, Passive, and Detractor counts into the calculator before treating a small-sample jump as a real trend.",
        href: "/tools/nps-calculator",
        linkLabel: "Open the NPS calculator",
      },
    ],
  },
};

export default async function TemplateDetailPage({ params }) {
  const { id } = await params;
  if (!isTemplateId(id)) notFound();
  const template = listTemplates().find((entry) => entry.id === id);
  if (!template) notFound();
  const meta = getGalleryMeta(id);
  const isForm = template.kind === "FORM" || isFormTemplateId(id);
  const projectKind = isForm ? "FORM" : "WAITLIST";
  const guide = templateGuides[id];
  const guidance = templateGuidance[id];
  const customQuestions = Array.isArray(template.snapshot.form?.customFields)
    ? template.snapshot.form.customFields
    : [];
  const visibleSections = template.snapshot.sections.filter((section) => section.visible);
  const heroSection = visibleSections.find((section) => section.type === "hero");
  const relatedTemplateIds = TEMPLATE_IDS.filter(
    (candidate) => candidate !== id && isFormTemplateId(candidate) === isForm,
  ).slice(0, 3);

  return (
    <PublicShell>
      <JsonLd
        data={[
          {
            "@type": "WebPage",
            name: meta.seoTitle,
            description: meta.seoDescription,
            url: absoluteUrl(`/templates/${id}`),
            isPartOf: { "@id": absoluteUrl("/#website") },
          },
          breadcrumbNode([
            { name: "Home", path: "/" },
            { name: "Templates", path: "/templates" },
            { name: meta.seoTitle, path: `/templates/${id}` },
          ]),
        ]}
      />
      <main id="main-content" className="scroll-mt-28">
        <section
          className={cn(containerClasses, `pt-14 pb-10 md:pt-18`)}
          aria-labelledby="template-title"
        >
          <nav aria-label="Breadcrumb">
            <Link
              prefetch={false}
              href="/templates"
              className="text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
            >
              ← All templates
            </Link>
          </nav>
          <p className={cn(eyebrowClasses, `mt-8`)}>
            <span className="inline-block size-1.5 shrink-0 rounded-full bg-product-accent-solid" />{" "}
            {template.category} template
          </p>
          <h1
            id="template-title"
            className="mt-5 max-w-3xl font-product-display text-5xl leading-tight font-medium tracking-tighter text-balance lg:text-6xl"
          >
            {meta.seoTitle}
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-normal text-product-text-secondary">
            {template.description}
            {meta.useCase !== template.description ? ` ${meta.useCase}` : ""}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <UseTemplateButton
              templateId={template.id}
              templateName={template.name}
              kind={projectKind}
              className="inline-flex min-h-13 cursor-pointer items-center justify-center gap-2 rounded-md border border-product-text-primary bg-product-accent-solid px-6 py-3 text-body font-semibold text-product-accent-label hover:bg-product-accent-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
            >
              Use this template free
            </UseTemplateButton>
            <span className="text-micro text-product-text-secondary">
              Free to use. Includes 500 visible responses/month (unlimited collection).
            </span>
          </div>
        </section>

        <section className={cn(containerClasses, `pb-10`)} aria-label="Template preview">
          <div className="overflow-hidden rounded-xl border border-product-border-subtle shadow-canvas">
            <WaitlistPageContent
              snapshot={template.snapshot}
              name={template.name}
              heroHeadingAs="h2"
              renderSignupForm={
                isForm
                  ? () => (
                      <SignupForm
                        key={template.id}
                        preview
                        showPreviewTrace={false}
                        kind="FORM"
                        formConfig={template.snapshot.form}
                        statusPage={template.snapshot.statusPage}
                        brand={template.snapshot.brand}
                        showReferrals={false}
                      />
                    )
                  : undefined
              }
            />
          </div>
          <p className="mt-3 text-micro text-product-text-secondary">
            {isForm
              ? "Try this form. Preview answers are not saved and files are not uploaded."
              : "Preview the template’s page sections and brand style. Customize the content when you create your waitlist."}
          </p>
        </section>

        <section
          className={cn(containerClasses, `grid gap-10 pb-14 md:grid-cols-2`)}
          aria-label="Template details"
        >
          <div>
            <h2 className="font-product-display text-section leading-snug font-semibold tracking-tight">
              Best for
            </h2>
            <ul className="mt-4 grid gap-2.5">
              {meta.bestFor.map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm">
                  <span
                    aria-hidden="true"
                    className="mt-1.5 size-1.5 shrink-0 rounded-full bg-product-accent-solid"
                  />
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-5 text-sm leading-relaxed text-product-text-secondary">
              {isForm ? (
                <>
                  Includes {customQuestions.length} pre-built questions in{" "}
                  <strong className="text-product-text-primary">
                    {template.snapshot.form?.presentationMode || "classic"}
                  </strong>{" "}
                  mode, conditional logic support, UTM tracking, and clean CSV export. Explore more{" "}
                  <Link
                    href="/docs/forms"
                    className="font-medium text-product-text-primary underline underline-offset-4 hover:text-product-success-text"
                  >
                    conversational form features
                  </Link>{" "}
                  or compare alternatives on{" "}
                  <Link
                    href="/compare/forms"
                    className="font-medium text-product-text-primary underline underline-offset-4 hover:text-product-success-text"
                  >
                    our form builder comparison
                  </Link>
                  .
                </>
              ) : (
                <>
                  Every Waitlyze waitlist template includes verified email confirmation, personal
                  referral links, queue-position status pages, UTM source attribution, and custom
                  domain publishing. Read our{" "}
                  <Link
                    href="/blog/waitlist-landing-page-checklist"
                    className="font-medium text-product-text-primary underline underline-offset-4 hover:text-product-success-text"
                  >
                    waitlist landing page checklist
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="/blog/referral-waitlist-guide"
                    className="font-medium text-product-text-primary underline underline-offset-4 hover:text-product-success-text"
                  >
                    referral waitlist guide
                  </Link>{" "}
                  to customize your copy before launch.
                </>
              )}
            </p>
          </div>
          <div>
            <h2 className="font-product-display text-section leading-snug font-semibold tracking-tight">
              What&apos;s inside
            </h2>
            <ul className="mt-4 grid gap-2.5">
              {visibleSections.map((section) => (
                <li key={section.id} className="flex items-baseline gap-2 text-sm">
                  <span className="font-semibold capitalize">{section.type}</span>
                  {"heading" in section && section.heading && (
                    <span className="truncate text-product-text-secondary">{section.heading}</span>
                  )}
                  {"note" in section && section.note && (
                    <span className="truncate text-product-text-secondary">{section.note}</span>
                  )}
                </li>
              ))}
            </ul>
            {isForm && customQuestions.length > 0 && (
              <div className="mt-6 text-sm">
                <h3 className="font-semibold">Questions in this template</h3>
                <ol className="mt-3 list-decimal space-y-2 pl-5 text-product-text-secondary">
                  {customQuestions.map((question) => (
                    <li key={question.id}>{question.label}</li>
                  ))}
                </ol>
                {guide && (
                  <p className="mt-3">
                    <Link className="underline underline-offset-4" href={`/blog/${guide[0]}`}>
                      {guide[1]}
                    </Link>
                  </p>
                )}
                {id === "form-beta-application" && (
                  <Link
                    className="mt-3 inline-block underline underline-offset-4"
                    href="/tools/beta-application-questions"
                  >
                    Choose questions for your beta
                  </Link>
                )}
                {id === "form-nps-feedback" && (
                  <p className="mt-3">
                    <Link className="underline underline-offset-4" href="/tools/nps-calculator">
                      Calculate your NPS and 95% confidence interval
                    </Link>
                  </p>
                )}
              </div>
            )}
            {guidance && (
              <div className="mt-6 rounded-xl border border-product-border-subtle bg-product-bg-surface p-4 text-sm text-product-text-secondary">
                <h3 className="font-semibold text-product-text-primary">{guidance.heading}</h3>
                <p className="mt-2 leading-relaxed">{guidance.body}</p>
                <ul className="mt-3 space-y-2.5">
                  {guidance.items.map((item) => (
                    <li key={item.label} className="leading-relaxed">
                      <strong className="text-product-text-primary">{item.label}:</strong>{" "}
                      {item.detail}{" "}
                      {item.href ? (
                        <Link
                          href={item.href}
                          className="font-medium text-product-text-primary underline underline-offset-4"
                        >
                          {item.linkLabel}
                        </Link>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="mt-6 rounded-xl border border-product-border-subtle bg-product-bg-surface p-4 text-sm text-product-text-secondary">
              <p className="font-semibold text-product-text-primary">
                Default copy &amp; conversion setup
              </p>
              {heroSection && (
                <p className="mt-2">
                  Hero headline:{" "}
                  <strong className="text-product-text-primary">{heroSection.heading}</strong>:{" "}
                  {heroSection.body}
                </p>
              )}
              {isForm ? (
                <p className="mt-2">
                  {template.snapshot.form.collectEmail
                    ? "Email collection is enabled."
                    : "Email collection is off, so people can respond anonymously."}{" "}
                  Review the questions and ending before publishing. Responses appear in your
                  project’s Responses tab. Learn about{" "}
                  <Link href="/docs/forms" className="underline underline-offset-4">
                    building and publishing a form
                  </Link>
                  .
                </p>
              ) : (
                <p className="mt-2">
                  Signup button:{" "}
                  <strong className="text-product-text-primary">
                    {template.snapshot.form.buttonText}
                  </strong>
                  .{" "}
                  {template.snapshot.form.doubleOptIn
                    ? "Email verification is enabled and needs a connected sender."
                    : "Signups join immediately without email verification."}{" "}
                  The confirmation page displays a personal referral link and queue position.
                  Compare platforms on our{" "}
                  <Link href="/compare" className="underline underline-offset-4">
                    waitlist software comparison
                  </Link>
                  .
                </p>
              )}
            </div>
          </div>
        </section>

        <section
          className={cn(containerClasses, `pb-14`)}
          aria-labelledby="related-templates-heading"
        >
          <h2
            id="related-templates-heading"
            className="font-product-display text-section leading-snug font-semibold tracking-tight"
          >
            Related templates
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {relatedTemplateIds.map((relatedId) => {
              const relatedMeta = getGalleryMeta(relatedId);
              return (
                <Link
                  key={relatedId}
                  prefetch={false}
                  href={`/templates/${relatedId}`}
                  className="group flex flex-col justify-between rounded-xl border border-product-border-subtle bg-product-bg-surface p-4 transition-colors hover:border-product-border-control"
                >
                  <div>
                    <h3 className="font-product-display text-base font-semibold tracking-tight group-hover:text-product-success-text">
                      {relatedMeta.seoTitle}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-product-text-secondary">
                      {relatedMeta.useCase}
                    </p>
                  </div>
                  <span className="mt-3 text-micro font-semibold text-product-text-primary">
                    Preview template →
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        <section
          className={cn(
            containerClasses,
            `flex items-center justify-between gap-8 py-14 pb-18 max-md:flex-col max-md:items-start`,
          )}
          aria-labelledby="template-cta-title"
        >
          <div>
            <p className={eyebrowClasses}>Ready when you are</p>
            <h2
              id="template-cta-title"
              className="mt-4 font-product-display text-4xl leading-tight font-semibold tracking-tighter text-balance max-sm:text-3xl lg:text-5xl"
            >
              Launch with the {template.name} template.
            </h2>
          </div>
          <div>
            <SignupButton>Start from this template</SignupButton>
            <UseTemplateButton
              templateId={template.id}
              templateName={template.name}
              kind={projectKind}
              className="mt-3 block cursor-pointer text-left text-micro text-product-text-secondary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
            >
              Or open creation with this template preselected →
            </UseTemplateButton>
          </div>
        </section>
      </main>
    </PublicShell>
  );
}
