import { AudienceTable } from "@/components/dashboard/audience-table";
import { audienceVisibility } from "@/lib/billing/audience-visibility.mjs";
import { loadReferralReviews } from "@/lib/campaigns/referral-review-read.mjs";
import prisma from "@/lib/prisma";
import { sanitizeLegacySnapshotForRead, templateSnapshotSchema } from "@/lib/templates/catalog.mjs";
import { requireCampaignPage } from "@/lib/workspaces/authorize";

export const metadata = { title: "Responses" };

function extractFieldDefs(parsed) {
  if (!parsed?.success) return [];
  const list = Array.isArray(parsed.data.form?.customFields) ? parsed.data.form.customFields : [];
  return list
    .filter((f) => f.type !== "statement" && f.type !== "hidden")
    .map((f) => ({ id: f.id, label: f.label, type: f.type }));
}

export default async function SubscribersPage({ params, searchParams }) {
  const { id } = await params;
  const { response, question } = await searchParams;
  const { campaign: waitlist, role } = await requireCampaignPage(id, "viewAudience");
  const visibility = await audienceVisibility(prisma, waitlist.workspaceId);
  const [draft, publication, reviewData] = await Promise.all([
    prisma.waitList.findFirst({
      where: { id, workspaceId: waitlist.workspaceId },
      select: { templateSnapshot: true },
    }),
    waitlist.publishedRevision
      ? prisma.waitListPublicationRevision.findUnique({
          where: {
            waitListId_revision: { waitListId: id, revision: waitlist.publishedRevision },
          },
          select: { snapshot: true },
        })
      : null,
    waitlist.kind === "FORM"
      ? { reviews: [], failed: false }
      : loadReferralReviews(prisma, id, visibility.where),
  ]);
  const draftSnapshot = templateSnapshotSchema.safeParse(draft?.templateSnapshot);
  const publishedSnapshot = templateSnapshotSchema.safeParse(
    sanitizeLegacySnapshotForRead(publication?.snapshot),
  );
  const snapshotCollectsPhone = (parsed) =>
    parsed.success &&
    (parsed.data.form.collectPhone === true || parsed.data.form.requirePhone === true);
  // Show the column for the active published form or a draft that has phone
  // capture selected, while keeping historical numbers visible until publish.
  const collectPhone =
    snapshotCollectsPhone(draftSnapshot) || snapshotCollectsPhone(publishedSnapshot);
  const defsMap = new Map();
  for (const def of [...extractFieldDefs(publishedSnapshot), ...extractFieldDefs(draftSnapshot)]) {
    if (!defsMap.has(def.id)) defsMap.set(def.id, def);
  }
  const formFieldDefs = Array.from(defsMap.values());
  const canManage = ["OWNER", "ADMIN"].includes(role);
  return (
    <div className="mt-6">
      <AudienceTable
        key={JSON.stringify([response, question])}
        initialQuestion={formFieldDefs.some((f) => f.id === question) ? question : ""}
        responseId={typeof response === "string" ? response : ""}
        waitlist={{ ...waitlist, collectPhone, formFieldDefs }}
        initialReviews={reviewData.reviews}
        initialReviewsFailed={reviewData.failed}
        canManage={canManage}
        canManageBilling={role === "OWNER"}
      />
    </div>
  );
}
