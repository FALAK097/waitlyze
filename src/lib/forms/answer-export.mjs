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
        answer.type === "group"
          ? JSON.stringify(answer.value)
          : formatCustomAnswerForExport(answer.value),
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

export function groupExportRows(items) {
  const rows = [
    [
      "response_id",
      "publication_revision",
      "question_id",
      "question_label",
      "row_id",
      "row_number",
      "column_id",
      "column_label",
      "column_type",
      "value",
    ],
  ];
  for (const item of items)
    for (const answer of Array.isArray(item.customFields) ? item.customFields : []) {
      if (answer?.type !== "group" || !Array.isArray(answer.value)) continue;
      const columns = new Map(
        (Array.isArray(answer.columns) ? answer.columns : []).map((column) => [column.id, column]),
      );
      for (const [index, row] of answer.value.entries()) {
        if (!row || typeof row !== "object" || !row.values || typeof row.values !== "object")
          continue;
        for (const [id, value] of Object.entries(row.values)) {
          const column = columns.get(id);
          rows.push([
            item.id,
            Number.isInteger(answer.sourceRevision) && answer.sourceRevision > 0
              ? answer.sourceRevision
              : "",
            answer.id,
            answer.label || "",
            row.id || "",
            index + 1,
            id,
            column?.label || id,
            column?.type || "",
            formatCustomAnswerForExport(value),
          ]);
        }
      }
    }
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
}
