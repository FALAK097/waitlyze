import { getWorkspaceUsageSummary } from "../billing/audience-visibility.mjs";
import { formFunnelQuestions, formPages } from "../forms/steps.mjs";

function hasNonEmptyValue(value) {
  return (
    value !== null &&
    value !== undefined &&
    value !== "" &&
    (!Array.isArray(value) || value.length > 0)
  );
}

function parseCustomFields(raw) {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function answerCountForFallback(question, questions, contactCounts) {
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

function aggregateAnswersByRevision(rows) {
  const byRevision = new Map();
  for (const row of rows) {
    const rev = Number(row.revision);
    let bucket = byRevision.get(rev);
    if (!bucket) {
      bucket = { email: 0, phone: 0, fields: new Map() };
      byRevision.set(rev, bucket);
    }
    if (typeof row.email === "string" && row.email !== "") bucket.email++;
    if (typeof row.phone === "string" && row.phone !== "") bucket.phone++;
    const seen = new Set();
    for (const entry of parseCustomFields(row.customFields)) {
      const id = String(entry?.id || "").toLowerCase();
      if (!id || seen.has(id)) continue;
      const answered =
        hasNonEmptyValue(entry?.value) ||
        (entry?.type === "matrix" &&
          entry?.parts &&
          typeof entry.parts === "object" &&
          Object.values(entry.parts).some(hasNonEmptyValue));
      if (!answered) continue;
      seen.add(id);
      bucket.fields.set(id, (bucket.fields.get(id) || 0) + 1);
    }
  }
  return byRevision;
}

function buildQuestionSteps({
  form,
  group,
  revisionAnswers,
  fallbackQuestions = [],
  fallbackContactCounts = { email: 0, phone: 0 },
}) {
  const funnelQuestions = formFunnelQuestions(form);
  const hasQuestionVisits = funnelQuestions.some((q) =>
    group.some((r) => r.step === q.id && Number(r.reached || 0) > 0),
  );
  const totalFinished = Number(group.find((r) => r.step === "total")?.finished || 0);
  const seenPageIds = new Set();

  return funnelQuestions.map((question) => {
    const isFirstOnPage = !seenPageIds.has(question.pageId);
    seenPageIds.add(question.pageId);

    const answers = revisionAnswers
      ? question.id === "email"
        ? revisionAnswers.email
        : question.id === "phone"
          ? revisionAnswers.phone
          : revisionAnswers.fields.get(String(question.id || "").toLowerCase()) || 0
      : answerCountForFallback(question, fallbackQuestions, fallbackContactCounts);

    const directRow = group.find((r) => r.step === question.id);
    const pageRow = group.find((r) => r.step === question.pageId);
    const directExits = Number(directRow?.exits || 0);
    // v.lastStep stores one step key per visit, so pageRow.exits and directRow.exits
    // are mutually exclusive. Assign page-level exits to the page's first question.
    const pageExits = isFirstOnPage ? Number(pageRow?.exits || 0) : 0;
    const dropOffs = directExits + pageExits;

    const directReached = Number(directRow?.reached || 0);
    const pageReached = Number(pageRow?.reached || 0);
    let rawViews = 0;
    if (directReached > 0) {
      rawViews = directReached + pageExits;
      if (question.pageId === "q-" + question.id && pageReached > rawViews) {
        rawViews = pageReached;
      }
    } else if (!hasQuestionVisits && pageReached > 0) {
      rawViews = pageReached;
    } else if (pageReached > 0 && question.pageId === "q-" + question.id) {
      rawViews = pageReached;
    } else if (pageExits > 0) {
      rawViews = pageExits;
    }

    const views = Math.max(rawViews, answers, dropOffs);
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
  const stale = new Date(now.getTime() - 30 * 60000).toISOString();
  const startIso = inRange.gte.toISOString();
  const endIso = inRange.lt.toISOString();
  const [counts, usage, periodRows, answerRows, timing] = await Promise.all([
    db.$queryRaw`SELECT v.revision,steps.key AS step,COUNT(*) AS reached,
 SUM(CASE WHEN s.submissionStatus!='PARTIAL' THEN 1 ELSE 0 END) AS finished,
 SUM(CASE WHEN s.submissionStatus='PARTIAL' THEN 1 ELSE 0 END) AS drafts,
 SUM(CASE WHEN (s.id IS NULL OR s.submissionStatus='PARTIAL') AND v.lastStep=steps.key AND julianday(v.updatedAt)<julianday(${stale}) THEN 1 ELSE 0 END) AS exits
 FROM form_visits v LEFT JOIN sign_ups s ON s.flowHash=v.id AND s.waitListId=v.waitListId,
 json_each(json_patch(v.reached,'{"total":1}')) steps
 WHERE v.waitListId=${waitListId} AND julianday(v.startedAt)>=julianday(${startIso}) AND julianday(v.startedAt)<julianday(${endIso})
 GROUP BY v.revision,steps.key ORDER BY v.revision DESC`,
    getWorkspaceUsageSummary(db, waitlist.workspaceId),
    db.$queryRaw`
      SELECT
        COUNT(*) AS "collected",
        COALESCE(SUM(CASE WHEN (${visibility.unrestricted} OR "freeAudienceVisible" = 1) THEN 1 ELSE 0 END), 0) AS "visible"
      FROM "sign_ups"
      WHERE "waitListId" = ${waitListId}
        AND "submissionStatus" != 'PARTIAL'
        AND julianday(COALESCE("submittedAt", "createdAt")) >= julianday(${startIso})
        AND julianday(COALESCE("submittedAt", "createdAt")) < julianday(${endIso})
    `,
    db.$queryRaw`
      SELECT v.revision, s.email, s.phone, s.customFields
      FROM form_visits v
      INNER JOIN sign_ups s ON s.flowHash = v.id AND s.waitListId = v.waitListId
      WHERE v.waitListId = ${waitListId}
        AND s.submissionStatus != 'PARTIAL'
        AND julianday(v.startedAt) >= julianday(${startIso})
        AND julianday(v.startedAt) < julianday(${endIso})
        AND (${visibility.unrestricted} OR s.freeAudienceVisible = 1)
      LIMIT 50000
    `,
    db.$queryRaw`WITH durations AS (
      SELECT (julianday(COALESCE(s.submittedAt, s.createdAt))-julianday(v.startedAt))*86400 AS seconds
      FROM form_visits v JOIN sign_ups s ON s.flowHash=v.id AND s.waitListId=v.waitListId
      WHERE v.waitListId=${waitListId} AND julianday(v.startedAt)>=julianday(${startIso})
      AND julianday(v.startedAt)<julianday(${endIso}) AND s.submissionStatus!='PARTIAL'
      AND julianday(COALESCE(s.submittedAt, s.createdAt))>=julianday(v.startedAt)
    ), ranked AS (
      SELECT seconds, ROW_NUMBER() OVER (ORDER BY seconds) AS position, COUNT(*) OVER () AS total FROM durations
    ) SELECT AVG(seconds) AS medianSeconds, MAX(total) AS samples FROM ranked
      WHERE position IN ((total+1)/2,(total+2)/2)`,
  ]);
  const collected = Number(periodRows?.[0]?.collected || 0);
  const visible = Number(periodRows?.[0]?.visible || 0);
  const answersByRevision = aggregateAnswersByRevision(answerRows || []);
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

  // Keep Drop-offs strictly aligned to tracked visits started in the period.
  const startedAnswering = totals.starts;
  const completions = totals.completed;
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
    const revisionAnswers = answersByRevision.get(revision) || {
      email: 0,
      phone: 0,
      fields: new Map(),
    };
    return {
      revision,
      starts: versionStarts,
      completed: versionCompleted,
      drafts: versionDrafts,
      steps: buildQuestionSteps({
        form,
        group,
        revisionAnswers,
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
          revisionAnswers: null,
          fallbackQuestions: questions,
          fallbackContactCounts: contactCounts,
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
    submissions: collected,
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
