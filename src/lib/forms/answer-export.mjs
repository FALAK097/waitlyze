import { csvCell, formatCustomAnswerForExport } from "../audience-query.mjs";

// A fixed schema exports any number of historical questions without joining reused IDs.
// Historical answers without provenance remain explicitly unversioned.
export function answerExportRows(items) {
  const rows = [
    [
      "response_id",
      "email",
      "created_at",
      "publication_revision",
      "question_id",
      "question_label",
      "question_type",
      "identity_status",
      "answer",
    ],
  ];
  for (const item of items) {
    for (const answer of Array.isArray(item.customFields) ? item.customFields : []) {
      if (!answer || typeof answer.id !== "string" || ["hidden", "statement"].includes(answer.type))
        continue;
      const revision =
        Number.isInteger(answer.sourceRevision) && answer.sourceRevision > 0
          ? answer.sourceRevision
          : null;
      rows.push([
        item.id,
        item.email || "",
        item.createdAt ? new Date(item.createdAt).toISOString() : "",
        revision ?? "",
        answer.id,
        answer.label || "",
        answer.type || "",
        revision ? "publication-scoped" : "unversioned",
        formatCustomAnswerForExport(answer.value),
      ]);
    }
  }
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
}

export function needsRevisionScopedExport(items, revision) {
  return items.some((item) =>
    (Array.isArray(item.customFields) ? item.customFields : []).some(
      (answer) =>
        answer &&
        typeof answer.id === "string" &&
        !["hidden", "statement"].includes(answer.type) &&
        (!Number.isInteger(answer.sourceRevision) ||
          answer.sourceRevision < 1 ||
          answer.sourceRevision !== revision),
    ),
  );
}
