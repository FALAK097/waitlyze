import { Badge } from "@/components/ui/badge";

const SAFE_DOWNLOAD_RE = /^(?:https:\/\/|\/(?!\/))/i;

export function formatCellPreview(value) {
  if (value == null || value === "") return "-";
  if (Array.isArray(value) && value[0]?.values)
    return value.length === 1 ? "1 entry" : value.length + " entries";
  if (Array.isArray(value)) return value.length ? value.join(", ") : "-";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "object")
    return (
      value.name ||
      value.url ||
      Object.values(value)
        .filter((v) => typeof v === "string")
        .join(", ") ||
      "-"
    );
  return String(value);
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function AnswerValue({ entry, def, responseId }) {
  const val = entry.value;
  if (Array.isArray(val) && val[0]?.values)
    return (
      <div className="grid gap-2">
        {val.map((row, i) => (
          <div key={row.id} className="rounded-lg bg-product-bg-inset p-2">
            <strong>Entry {i + 1}</strong>
            {Object.entries(row.values).map(([key, text]) => (
              <div className="wrap-anywhere" key={key}>
                {entry.columns?.find((c) => c.id === key)?.label || key} · {String(text)}
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  if (val && typeof val === "object" && !Array.isArray(val) && !("key" in val))
    return (
      <span>
        {Object.values(val)
          .filter((v) => typeof v === "string")
          .join(", ")}
      </span>
    );
  if (val == null || val === "") {
    return <span className="text-product-text-secondary">-</span>;
  }

  const privateFile =
    entry.type === "file" &&
    typeof val.key === "string" &&
    val.key.startsWith("form-uploads/private/");
  if (typeof val === "object" && !Array.isArray(val) && (val.url || privateFile)) {
    const safeUrl = privateFile
      ? "/api/forms/download?" +
        new URLSearchParams({
          project: val.key.split("/")[2],
          response: responseId,
          field: entry.id,
        })
      : SAFE_DOWNLOAD_RE.test(String(val.url))
        ? String(val.url)
        : null;
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-product-border-subtle bg-product-bg-inset px-3 py-2">
        <div className="min-w-0">
          <p className="m-0 truncate text-sm font-medium text-product-text-primary">
            {val.name || "Uploaded file"}
          </p>
          {val.size ? (
            <p className="m-0 text-xs text-product-text-secondary">{formatBytes(val.size)}</p>
          ) : null}
        </div>
        {safeUrl ? (
          <a
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-medium text-product-text-primary underline underline-offset-4"
          >
            Download
          </a>
        ) : null}
      </div>
    );
  }

  if (Array.isArray(val)) {
    if (val.length === 0) return <span className="text-product-text-secondary">-</span>;
    return (
      <div className="flex flex-wrap gap-1.5">
        {val.map((item) => (
          <Badge key={String(item)} variant="outline">
            {String(item)}
          </Badge>
        ))}
      </div>
    );
  }

  if (def?.type === "select") return <Badge variant="tag">{String(val)}</Badge>;
  if (def?.type === "number") return <span className="tabular-nums">{String(val)}</span>;
  if (def?.type === "rating") {
    return <Badge variant="secondary">{String(val)} stars</Badge>;
  }

  if (def?.type === "nps") {
    const score = Number(val);
    const segment = score >= 9 ? "Promoter" : score >= 7 ? "Passive" : "Detractor";
    return (
      <span className="inline-flex items-center gap-2">
        <Badge variant="secondary">{String(val)} / 10</Badge>
        <span className="text-xs text-product-text-secondary">{segment}</span>
      </span>
    );
  }

  if (typeof val === "boolean") {
    return <Badge variant="outline">{val ? "Yes" : "No"}</Badge>;
  }

  return <span className="break-words whitespace-pre-wrap">{String(val)}</span>;
}

/**
 * Displays structured form answers, tags, qualification score, and hidden URL fields
 * inside the respondent profile drawer.
 */
export function FormResponsesDrawerSection({ profile, fieldDefs = [] }) {
  const recorded = Array.isArray(profile?.customFields) ? profile.customFields : [];
  const answered = new Set(recorded.map((answer) => String(answer.id).toLowerCase()));
  const answers = [
    ...recorded,
    ...fieldDefs
      .filter(
        (def) => !answered.has(def.id.toLowerCase()) && !["hidden", "statement"].includes(def.type),
      )
      .map((def) => ({ id: def.id, value: null })),
  ];
  const tags = Array.isArray(profile?.tags) ? profile.tags : [];
  const hiddenEntries =
    profile?.hiddenFields && typeof profile.hiddenFields === "object"
      ? Object.entries(profile.hiddenFields).filter(([, value]) => value != null && value !== "")
      : [];
  const defMap = new Map(fieldDefs.map((def) => [def.id.toLowerCase(), def]));
  const hasMetadata =
    profile?.submissionStatus && profile.submissionStatus !== "COMPLETED"
      ? true
      : Boolean(
          profile?.qualificationScore ||
          tags.length > 0 ||
          hiddenEntries.length > 0 ||
          profile?.endingId,
        );

  if (answers.length === 0 && !hasMetadata) return null;

  return (
    <div className="mt-6 grid gap-4 border-t border-product-border-subtle pt-5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="m-0 text-sm font-semibold text-product-text-primary">Answers</h3>
        {profile?.submissionStatus ? (
          <Badge variant="outline">{profile.submissionStatus}</Badge>
        ) : null}
      </div>

      {hasMetadata && (
        <div className="flex flex-wrap items-center gap-2">
          {typeof profile?.qualificationScore === "number" && profile.qualificationScore !== 0 ? (
            <Badge variant="secondary">Score: {profile.qualificationScore} pts</Badge>
          ) : null}
          {tags.map((tag) => (
            <Badge key={tag} variant="outline">
              #{tag}
            </Badge>
          ))}
          {profile?.endingId ? (
            <span className="text-xs text-product-text-secondary">Ending: {profile.endingId}</span>
          ) : null}
        </div>
      )}

      {answers.length > 0 && (
        <dl className="grid gap-4 text-sm">
          {answers.map((entry, idx) => {
            const def = entry?.id ? defMap.get(String(entry.id).toLowerCase()) : null;
            return (
              <div key={`${entry?.id || idx}`} className="grid gap-1">
                <dt className="text-xs font-medium text-product-text-secondary">
                  {def?.label || entry?.label || entry?.id || `Question ${idx + 1}`}
                </dt>
                <dd className="m-0 text-product-text-primary">
                  <AnswerValue responseId={profile.id} entry={entry} def={def} />
                </dd>
              </div>
            );
          })}
        </dl>
      )}

      {hiddenEntries.length > 0 && (
        <div className="grid gap-2 border-t border-product-border-subtle pt-3">
          <p className="m-0 text-xs font-medium text-product-text-secondary">Hidden URL fields</p>
          <div className="flex flex-wrap gap-2">
            {hiddenEntries.map(([key, val]) => (
              <Badge key={key} variant="outline">
                {key}: {String(val)}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
