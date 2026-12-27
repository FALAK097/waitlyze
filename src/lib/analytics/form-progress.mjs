import { getWorkspaceUsageSummary } from "../billing/audience-visibility.mjs";
import { formFunnelQuestions, formPages } from "../forms/steps.mjs";

function answerCountForQuestion(question, questions, contactCounts) {
  if (question.id === "email") return Number(contactCounts?.email || 0);
  if (question.id === "phone") return Number(contactCounts?.phone || 0);
  const direct = questions.find((item) => item.id === question.id);
  if (direct) return Number(direct.responseCount || 0);
  const prefix = question.id + ".";
  const matrixRows = questions.filter((item) => item.id.startsWith(prefix));
  if (matrixRows.length) {
    return Math.max(0, ...matrixRows.map((row) => Number(row.responseCount || 0)));
  }
  return 0;
}

function buildQuestionSteps({ form, group, startedAnswering, questions, contactCounts }) {
  const funnelQuestions = formFunnelQuestions(form);
  const legacyPage = group.find((r) => r.step === "page");
  const contactPage = group.find((r) => r.step === "contact");
  const hasQuestionVisits = funnelQuestions.some((q) =>
    group.some((r) => r.step === q.id && Number(r.reached || 0) > 0),
  );
  const hasQuestionExits = funnelQuestions.some((q) =>
    group.some((r) => r.step === q.id && Number(r.exits || 0) > 0),
  );
  const legacyPageExits = Number(legacyPage?.exits || 0);
  const parentPages = formPages(form);
  const totalFinished = Number(group.find((r) => r.step === "total")?.finished || 0);

  return funnelQuestions.map((question, idx) => {
    const answers = answerCountForQuestion(question, questions, contactCounts);
    const directRow = group.find((r) => r.step === question.id);
    const matchingPage = parentPages.find((p) => p.field === question.id);
    const pageRow = matchingPage ? group.find((r) => r.step === matchingPage.id) : null;
    const isContact = question.id === "email" || question.id === "phone";

    let rawViews = 0;
    if (directRow && Number(directRow.reached || 0) > 0) {
      rawViews = Number(directRow.reached);
    } else if (isContact && contactPage && Number(contactPage.reached || 0) > 0) {
      rawViews = Number(contactPage.reached);
    } else if (pageRow && Number(pageRow.reached || 0) > 0) {
      rawViews = Number(pageRow.reached);
    } else if (!hasQuestionVisits && legacyPage && Number(legacyPage.reached || 0) > 0) {
      rawViews = Number(legacyPage.reached);
    } else {
      rawViews = startedAnswering;
    }

    const views = Math.max(rawViews, answers);
    const directExits = Number(directRow?.exits || 0);
    const dropOffs =
      directExits > 0
        ? directExits
        : !hasQuestionExits && legacyPageExits > 0 && idx === 0
          ? legacyPageExits
          : 0;
    const dropOffRate = views > 0 ? Math.round((dropOffs / views) * 100) : 0;

    return {
      id: question.id,
      label: question.label,
      type: question.type,
      required: question.required,
      field: question.field,
      views,
      answers,
      reached: views,
      completed: directRow ? Number(directRow.finished || 0) : totalFinished,
      dropOffs,
      dropOffRate,
    };
  });
}

export async function formProgress(
  db,
  {
    waitListId,
    waitlist,
    inRange,
    visibility,
    visitors = 0,
    questions = [],
    contactCounts = { email: 0, phone: 0 },
    uniqueRespondents = 0,
    currentSnapshot = null,
  },
) {
  const now = new Date();
  const completed = { waitListId, submissionStatus: { not: "PARTIAL" }, createdAt: inRange };
  const [counts, usage, visible, collected, timing] = await Promise.all([
    db.$queryRaw`SELECT v.revision,steps.key AS step,COUNT(*) AS reached,
 SUM(CASE WHEN s.submissionStatus!='PARTIAL' THEN 1 ELSE 0 END) AS finished,
 SUM(CASE WHEN s.submissionStatus='PARTIAL' THEN 1 ELSE 0 END) AS drafts,
 SUM(CASE WHEN (s.id IS NULL OR s.submissionStatus='PARTIAL') AND v.lastStep=steps.key THEN 1 ELSE 0 END) AS exits
 FROM form_visits v LEFT JOIN sign_ups s ON s.flowHash=v.id AND s.waitListId=v.waitListId,
 json_each(json_patch(v.reached,'{"total":1}')) steps
 WHERE v.waitListId=${waitListId} AND julianday(v.startedAt)>=julianday(${inRange.gte.toISOString()}) AND julianday(v.startedAt)<julianday(${inRange.lt.toISOString()})
 GROUP BY v.revision,steps.key ORDER BY v.revision DESC`,
    getWorkspaceUsageSummary(db, waitlist.workspaceId),
    db.signUp.count({ where: { ...completed, ...visibility.where } }),
    db.signUp.count({ where: completed }),
    db.$queryRaw`WITH durations AS (
      SELECT (julianday(s.submittedAt)-julianday(v.startedAt))*86400 AS seconds
      FROM form_visits v JOIN sign_ups s ON s.flowHash=v.id AND s.waitListId=v.waitListId
      WHERE v.waitListId=${waitListId} AND julianday(v.startedAt)>=julianday(${inRange.gte.toISOString()})
      AND julianday(v.startedAt)<julianday(${inRange.lt.toISOString()}) AND s.submissionStatus!='PARTIAL'
      AND julianday(s.submittedAt)>=julianday(v.startedAt)
    ), ranked AS (
      SELECT seconds, ROW_NUMBER() OVER (ORDER BY seconds) AS position, COUNT(*) OVER () AS total FROM durations
    ) SELECT AVG(seconds) AS medianSeconds, MAX(total) AS samples FROM ranked
      WHERE position IN ((total+1)/2,(total+2)/2)`,
  ]);
  const versions = [...new Set(counts.map((r) => Number(r.revision)))];
  const revisions = versions.length
    ? await db.waitListPublicationRevision.findMany({
        where: { waitListId, revision: { in: versions.slice(0, 10) } },
        select: { revision: true, snapshot: true },
        orderBy: { revision: "desc" },
      })
    : [];

  const totals = counts
    .filter((row) => row.step === "total")
    .reduce(
      (result, row) => ({
        starts: result.starts + Number(row.reached),
        completed: result.completed + Number(row.finished),
        drafts: result.drafts + Number(row.drafts),
      }),
      { starts: 0, completed: 0, drafts: 0 },
    );

  const startedAnswering = Math.max(totals.starts, collected);
  const completions = collected;
  const formViews = Math.max(Number(visitors || 0), startedAnswering);
  const preStartDropOffs = Math.max(0, formViews - startedAnswering);
  const preStartDropOffRate = formViews > 0 ? Math.round((preStartDropOffs / formViews) * 100) : 0;

  let versionEntries = revisions.map(({ revision, snapshot }) => {
    const group = counts.filter((r) => Number(r.revision) === revision);
    const total = group.find((r) => r.step === "total");
    const versionStarts = Math.max(Number(total?.reached || 0), 0);
    const versionCompleted = Number(total?.finished || 0);
    const versionDrafts = Number(total?.drafts || 0);
    const form = snapshot?.form || {};
    return {
      revision,
      starts: versionStarts,
      completed: versionCompleted,
      drafts: versionDrafts,
      steps: buildQuestionSteps({
        form,
        group,
        startedAnswering: Math.max(
          versionStarts,
          revisions.length === 1 ? collected : versionCompleted,
        ),
        questions,
        contactCounts,
      }),
      pages: formPages(form).map((page) => {
        const row = group.find((r) => r.step === page.id);
        return {
          ...page,
          reached: Number(row?.reached || 0),
          completed: Number(row?.finished || 0),
          exits: Number(row?.exits || 0),
        };
      }),
    };
  });

  if (!versionEntries.length && currentSnapshot?.form && (formViews > 0 || collected > 0)) {
    const form = currentSnapshot.form;
    versionEntries = [
      {
        revision: waitlist.publishedRevision || 1,
        starts: startedAnswering,
        completed: completions,
        drafts: 0,
        steps: buildQuestionSteps({
          form,
          group: [],
          startedAnswering,
          questions,
          contactCounts,
        }),
        pages: formPages(form).map((page) => ({
          ...page,
          reached: startedAnswering,
          completed: completions,
          exits: 0,
        })),
      },
    ];
  }

  return {
    waitListId,
    formViews,
    startedAnswering,
    completions,
    preStartDropOffs,
    preStartDropOffRate,
    uniqueRespondents: Number(uniqueRespondents || 0),
    summary: {
      starts: startedAnswering,
      completed: completions,
      drafts: totals.drafts,
    },
    timing: {
      medianSeconds: timing[0]?.medianSeconds == null ? null : Number(timing[0].medianSeconds),
      samples: Number(timing[0]?.samples || 0),
    },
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
    versions: versionEntries,
  };
}
