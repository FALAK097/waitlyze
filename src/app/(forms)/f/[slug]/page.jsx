import { notFound } from "next/navigation";
import { cache } from "react";

import { ConversionTracking } from "@/components/forms/conversion-tracking";
import { PublishedWaitlistPage } from "@/components/product/published-waitlist-page";
import { checkFormLifecycle } from "@/lib/campaigns/form-rules.mjs";
import { resolvePublishedWaitlistPage } from "@/lib/campaigns/published-waitlist-page.mjs";
import { env } from "@/lib/env.mjs";
import { formPageSnapshot } from "@/lib/forms/page-snapshot.mjs";
import prisma from "@/lib/prisma";
import { SITE_URL } from "@/lib/site-metadata";

import { ImpressionTracker } from "../../w/[slug]/impression-tracker";
import { SignupForm } from "../../w/[slug]/signup-form";

export const dynamic = "force-dynamic";

const publishedFormPage = cache(async function publishedFormPage(slug) {
  const waitList = await prisma.waitList.findUnique({
    where: { publicSlug: slug },
    select: {
      id: true,
      workspaceId: true,
      kind: true,
      name: true,
      status: true,
      publishedRevision: true,
      showReferrals: true,
      trackingConfig: true,
      _count: {
        select: { signUps: { where: { canceledAt: null, submissionStatus: { not: "PARTIAL" } } } },
      },
    },
  });
  return resolvePublishedWaitlistPage(waitList);
});

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const page = await publishedFormPage(slug);
  if (!page || page.paused) {
    return { title: "Form unavailable", robots: { index: false, follow: false } };
  }
  const hero = page.snapshot.sections.find((section) => section.type === "hero");
  const title = page.snapshot.seo.title || page.waitList.name || hero?.heading || "Form";
  const description = page.snapshot.seo.description || hero?.body || "";
  const path = `/f/${encodeURIComponent(slug)}`;
  const rawImage = page.snapshot.seo.image?.trim() || "";
  const normalizedImage = /^(?:https:\/\/|\/(?!\/))/i.test(rawImage) ? rawImage : "";
  const image = normalizedImage.startsWith("/") ? `${SITE_URL}${normalizedImage}` : normalizedImage;
  const images = image ? [{ url: image }] : [];
  const favicon =
    typeof page.snapshot.brand.favicon === "string" &&
    /^(https:\/\/|\/(?!\/)|data:image\/)/i.test(page.snapshot.brand.favicon.trim())
      ? page.snapshot.brand.favicon.trim()
      : "";

  return {
    title,
    description,
    robots: { index: page.snapshot.seo.indexable, follow: page.snapshot.seo.indexable },
    alternates: { canonical: path },
    ...(favicon ? { icons: { icon: favicon } } : {}),
    openGraph: {
      type: "website",
      siteName: page.waitList.name || "Waitlyze",
      url: path,
      title,
      description,
      images,
    },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, images },
  };
}

/**
 * Standalone public hosted Form route (/f/[slug]) supporting conversational, multi-step,
 * classic single-page, and full-landing layouts with custom domains and brand tokens.
 */
export default async function PublicHostedFormPage({ params }) {
  const { slug } = await params;
  const page = await publishedFormPage(slug);
  if (!page) return notFound();
  if (page.paused) {
    return (
      <main className="grid min-h-screen place-items-center bg-product-bg-page px-6 py-12 text-center font-product-sans text-product-text-primary xl:py-30">
        <section className="w-full max-w-160">
          <p className="mb-9 text-lg font-semibold text-product-text-secondary">
            {page.waitList.name || "Form"}
          </p>
          <h1 className="mb-5 font-product-display text-5xl leading-none font-semibold tracking-tighter text-balance lg:text-7xl">
            This form is paused
          </h1>
          <p className="mx-auto max-w-155 text-lg leading-relaxed text-product-text-secondary">
            Submissions aren’t open right now. Please check back later.
          </p>
        </section>
      </main>
    );
  }

  const lifecycle = checkFormLifecycle(page.snapshot.form, page.waitList._count?.signUps ?? 0);
  const hero = page.snapshot.sections.find((section) => section.type === "hero");
  const formSection = page.snapshot.sections.find((section) => section.type === "form");
  const resolvedPage = {
    ...page,
    snapshot: formPageSnapshot(page.snapshot, page.waitList.name || ""),
  };

  const optionSeed = crypto.randomUUID();
  return (
    <PublishedWaitlistPage
      page={resolvedPage}
      hideCounts={true}
      impressionTracker={<ImpressionTracker waitListId={page.waitList.id} />}
      conversionTracking={<ConversionTracking config={page.waitList.trackingConfig} />}
      renderSignupForm={(_section, snapshot) => (
        <SignupForm
          slug={slug}
          waitListId={page.waitList.id}
          kind={page.waitList.kind || "FORM"}
          showReferrals={page.waitList.showReferrals}
          revision={page.waitList.publishedRevision}
          optionSeed={optionSeed}
          formConfig={{
            ...snapshot.form,
            enablePartialSubmissions: Boolean(
              snapshot.form.enablePartialSubmissions && page.canPartialSubmissions,
            ),
          }}
          statusPage={snapshot.statusPage}
          brand={snapshot.brand}
          lifecycle={lifecycle}
          pageHeading={formSection?.heading || hero?.heading || page.waitList.name || ""}
          turnstileSiteKey={
            snapshot.form.requireTurnstile ? env.TURNSTILE_SITE_KEY?.trim() || "" : ""
          }
        />
      )}
    />
  );
}
