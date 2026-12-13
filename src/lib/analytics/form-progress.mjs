import { getWorkspaceUsageSummary } from "../billing/audience-visibility.mjs";
import { formPages } from "../forms/steps.mjs";

export async function formProgress(db, { waitListId, waitlist, inRange, visibility }) {
  const now = new Date();
  const stale = new Date(now.getTime() - 30 * 60000).toISOString();
  const completed = { waitListId, submissionStatus: { not: "PARTIAL" }, createdAt: inRange };
  const [counts, usage, visible, collected] = await Promise.all([
    db.$queryRaw`SELECT v.revision,steps.key AS step,COUNT(*) AS reached,
 SUM(CASE WHEN s.submissionStatus!='PARTIAL' THEN 1 ELSE 0 END) AS finished,
 SUM(CASE WHEN s.submissionStatus='PARTIAL' THEN 1 ELSE 0 END) AS drafts,
 SUM(CASE WHEN s.id IS NULL AND v.lastStep=steps.key AND v.updatedAt<${stale} THEN 1 ELSE 0 END) AS exits
 FROM form_visits v LEFT JOIN sign_ups s ON s.flowHash=v.id AND s.waitListId=v.waitListId,
 json_each(json_patch(v.reached,'{"total":1}')) steps
 WHERE v.waitListId=${waitListId} AND v.startedAt>=${inRange.gte.toISOString()} AND v.startedAt<${inRange.lt.toISOString()}
 GROUP BY v.revision,steps.key ORDER BY v.revision DESC`,
    getWorkspaceUsageSummary(db, waitlist.workspaceId),
    db.signUp.count({ where: { ...completed, ...visibility.where } }),
    db.signUp.count({ where: completed }),
  ]);
  const versions = [...new Set(counts.map((r) => Number(r.revision)))];
  const revisions = await db.waitListPublicationRevision.findMany({
    where: { waitListId, revision: { in: versions.slice(0, 10) } },
    select: { revision: true, snapshot: true },
    orderBy: { revision: "desc" },
  });
  return {
    waitListId,
    collected,
    visible,
    locked: collected - visible,
    plan: usage.plan,
    used: usage.monthlyVisibleUsed,
    limit: usage.monthlyVisibleLimit,
    reset: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1))
      .toISOString()
      .slice(0, 10),
    more: versions.length > 10,
    versions: revisions.map(({ revision, snapshot }) => {
      const group = counts.filter((r) => Number(r.revision) === revision);
      const total = group.find((r) => r.step === "total");
      return {
        revision,
        starts: Number(total.reached),
        completed: Number(total.finished),
        drafts: Number(total.drafts),
        pages: formPages(snapshot.form).map((page) => {
          const row = group.find((r) => r.step === page.id);
          return {
            ...page,
            reached: Number(row?.reached || 0),
            completed: Number(row?.finished || 0),
            exits: Number(row?.exits || 0),
          };
        }),
      };
    }),
  };
}
