import { notFound } from "next/navigation";
import { cache } from "react";

import { WaitlistPageContent } from "@/components/product/waitlist-page-content";
import { getWorkspaceEntitlements } from "@/lib/billing/plans.mjs";
import { checkFormLifecycle } from "@/lib/campaigns/form-rules.mjs";
import { env } from "@/lib/env.mjs";
import prisma from "@/lib/prisma";
import {
  publicSnapshot,
  sanitizeLegacySnapshotForRead,
  templateSnapshotSchema,
} from "@/lib/templates/catalog.mjs";

import { ImpressionTracker } from "../../w/[slug]/impression-tracker";
import { SignupForm } from "../../w/[slug]/signup-form";
import { EmbedResizeBridge } from "./embed-resize-bridge";

export const dynamic = "force-dynamic";

const getWaitListMetadata = cache(async (id) => {
  return await prisma.waitList.findUnique({
    where: { id, status: "PUBLISHED" },
    select: {
      name: true,
      description: true,
      ogTitle: true,
      ogDescription: true,
      ogImage: true,
    },
  });
});

export async function generateMetadata(props) {
  const params = await props.params;
  const { id } = params;

  const waitList = await getWaitListMetadata(id);

  if (!waitList) {
    return {
      robots: { index: false, follow: false },
      title: "Not Found, Check the URL and try again",
      description: "The requested waitlist could not be found.",
    };
  }

  const title = waitList.ogTitle || waitList.name.charAt(0).toUpperCase() + waitList.name.slice(1);
  const description =
    waitList.ogDescription ||
    waitList.description ||
    "Preview and test your waitlist form before sharing it with your audience.";

  return {
    robots: { index: false, follow: false },
    title,
    description,
    openGraph: {
      title,
      description,
      ...(waitList.ogImage && {
        images: [
          {
            url: waitList.ogImage,
            width: 1200,
            height: 630,
            alt: `${title} Preview`,
          },
        ],
      }),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(waitList.ogImage && {
        images: [waitList.ogImage],
      }),
    },
  };
}

export default async function WaitListsPreviewPage(props) {
  const [params, searchParams] = await Promise.all([props.params, props.searchParams]);
  const { id } = params;
  const embedTheme = searchParams?.theme === "dark" ? "dark" : "light";
  const compact = searchParams?.compact === "1";
  const structured = await prisma.waitList.findUnique({
    where: { id },
    select: {
      id: true,
      workspaceId: true,
      kind: true,
      name: true,
      publicSlug: true,
      status: true,
      showReferrals: true,
      publishedRevision: true,
      _count: {
        select: { signUps: { where: { canceledAt: null, submissionStatus: { not: "PARTIAL" } } } },
      },
    },
  });
  if (structured?.status === "PAUSED")
    return (
      <main className="grid min-h-screen place-items-center bg-product-bg-page px-6 py-12 text-center font-product-sans text-product-text-primary xl:py-30">
        <section className="w-full max-w-160">
          <h1 className="mb-5 font-product-display text-5xl leading-none font-semibold tracking-tighter text-balance lg:text-7xl">
            Signups are paused
          </h1>
          <p className="mx-auto max-w-155 text-lg leading-relaxed text-product-text-secondary">
            Please check back later.
          </p>
        </section>
      </main>
    );
  if (structured?.status === "PUBLISHED" && structured.publishedRevision) {
    const publication = await prisma.waitListPublicationRevision.findUnique({
      where: { waitListId_revision: { waitListId: id, revision: structured.publishedRevision } },
      select: { snapshot: true },
    });
    const parsed = templateSnapshotSchema.safeParse(
      sanitizeLegacySnapshotForRead(publication?.snapshot),
    );
    if (parsed.success) {
      const entitlements = await getWorkspaceEntitlements(prisma, structured.workspaceId);
      const lifecycle = checkFormLifecycle(parsed.data.form, structured._count?.signUps ?? 0);
      const embedSnapshot = {
        ...publicSnapshot(parsed.data),
        sections: [
          {
            id: "embed-form",
            type: "form",
            visible: true,
            variant: "default",
            heading: "",
            body: "",
          },
        ],
      };
      const optionSeed = crypto.randomUUID();
      return (
        <>
          <EmbedResizeBridge />
          <ImpressionTracker waitListId={id} />
          <WaitlistPageContent
            snapshot={embedSnapshot}
            name={structured.name}
            previewViewport="mobile"
            forcePoweredBy={!entitlements.removeBranding}
            renderSignupForm={(_section, snapshot) => (
              <SignupForm
                slug={structured.publicSlug || undefined}
                waitListId={id}
                kind={structured.kind || "WAITLIST"}
                showReferrals={structured.showReferrals}
                revision={structured.publishedRevision}
                optionSeed={optionSeed}
                formConfig={{
                  ...snapshot.form,
                  enablePartialSubmissions: Boolean(
                    snapshot.form.enablePartialSubmissions && entitlements.partialSubmissions,
                  ),
                }}
                statusPage={snapshot.statusPage}
                brand={snapshot.brand}
                lifecycle={lifecycle}
                embedTheme={embedTheme}
                compact={compact}
                turnstileSiteKey={
                  snapshot.form.requireTurnstile ? env.TURNSTILE_SITE_KEY?.trim() || "" : ""
                }
              />
            )}
          />
        </>
      );
    }
  }

  return notFound();
}
