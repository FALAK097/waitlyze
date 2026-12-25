"use client";

import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { normalizeSignature, signatureSvg } from "@/lib/forms/signature.mjs";

const SAFE_DOWNLOAD_RE = /^(?:https:\/\/|\/(?!\/))/i;

export function formatCellPreview(value) {
  if (value == null || value === "") return "-";
  if (Array.isArray(value) && value[0]?.values)
    return value.length === 1 ? "1 entry" : value.length + " entries";
  if (Array.isArray(value))
    return value.length ? value.map((item) => item?.name ?? item).join(", ") : "-";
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

const R2_PUBLIC_BASE = (
  process.env.NEXT_PUBLIC_R2_PUBLIC_URL || "https://assets.waitlyze.com"
).replace(/\/$/, "");

function resolveUploadedSignatureUrl(file, { project, responseId, fieldId }) {
  if (!file || typeof file.key !== "string") return null;
  if (file.key.startsWith("form-uploads/private/")) {
    return (
      "/api/forms/download?" +
      new URLSearchParams({
        project: project || file.key.split("/")[2] || "",
        response: responseId,
        field: fieldId,
      })
    );
  }
  if (
    R2_PUBLIC_BASE &&
    file.key.startsWith("form-uploads/") &&
    file.key !== "form-uploads/preview"
  ) {
    return `${R2_PUBLIC_BASE}/${file.key}`;
  }
  return null;
}

function AnswerValue({ entry, def, responseId, index = 0 }) {
  if (entry.type === "signature") {
    const signature = normalizeSignature(entry.parts);
    if (!signature) return <span>{formatCellPreview(entry.value)}</span>;
    if (signature.method === "uploaded" && signature.file) {
      const safeSigUrl = resolveUploadedSignatureUrl(signature.file, {
        responseId,
        fieldId: entry.id,
      });
      return (
        <div className="grid gap-2">
          <span>{signature.name}</span>
          {safeSigUrl ? (
            <div className="grid max-w-md gap-2 rounded-lg border border-product-border-subtle bg-product-bg-inset p-2">
              <img
                className="max-h-40 w-auto max-w-full rounded bg-white object-contain p-2"
                src={safeSigUrl}
                alt={"Signature of " + signature.name}
              />
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-product-text-secondary">
                <span className="truncate">
                  {signature.file.name}
                  {signature.file.size ? ` (${formatBytes(signature.file.size)})` : ""}
                </span>
                <a
                  href={safeSigUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-product-accent font-medium hover:underline"
                >
                  Open
                </a>
              </div>
            </div>
          ) : (
            <span className="text-xs text-product-text-secondary">{signature.file.name}</span>
          )}
        </div>
      );
    }
    return (
      <div className="grid gap-2">
        <span>{signature.name}</span>
        {signature.method === "drawn" ? (
          <img
            className="w-full max-w-md rounded-lg border border-product-border-subtle"
            src={"data:image/svg+xml;charset=utf-8," + encodeURIComponent(signatureSvg(signature))}
            alt={"Signature of " + signature.name}
          />
        ) : (
          <span className="font-serif text-xl italic">{signature.name}</span>
        )}
      </div>
    );
  }

  if (entry.type === "file" && Array.isArray(entry.value))
    return (
      <div className="grid gap-2">
        {entry.value.map((value, i) => (
          <AnswerValue
            key={i}
            index={i}
            entry={{ ...entry, value }}
            def={def}
            responseId={responseId}
          />
        ))}
      </div>
    );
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
          index: String(index),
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

  if ((entry.type || def?.type) === "ranking" && Array.isArray(val)) {
    if (val.length === 0) return <span className="text-product-text-secondary">-</span>;
    return (
      <ol className="m-0 flex list-none flex-wrap gap-1.5 p-0">
        {val.map((item, idx) => (
          <li key={String(item)}>
            <Badge variant="outline" className="h-auto max-w-full wrap-anywhere whitespace-normal">
              {idx + 1}. {String(item)}
            </Badge>
          </li>
        ))}
      </ol>
    );
  }

  if (Array.isArray(val)) {
    if (val.length === 0) return <span className="text-product-text-secondary">-</span>;
    return (
      <div className="flex flex-wrap gap-1.5">
        {val.map((item) => (
          <Badge
            key={String(item)}
            variant="outline"
            className="h-auto max-w-full wrap-anywhere whitespace-normal"
          >
            {String(item)}
          </Badge>
        ))}
      </div>
    );
  }

  if ((entry.type || def?.type) === "select")
    return (
      <Badge variant="tag" className="wrap-anywhere">
        {String(val)}
      </Badge>
    );
  if ((entry.type || def?.type) === "number")
    return <span className="tabular-nums">{String(val)}</span>;
  if ((entry.type || def?.type) === "rating") {
    return <Badge variant="secondary">{String(val)} stars</Badge>;
  }
  if ((entry.type || def?.type) === "scale") {
    return (
      <Badge variant="secondary">
        {def?.max != null ? `${String(val)} / ${def.max}` : String(val)}
      </Badge>
    );
  }

  if ((entry.type || def?.type) === "nps") {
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

function formatAnswerPlain(entry) {
  const val = entry?.value;
  if (val == null || val === "") return "-";
  if (Array.isArray(val) && val[0]?.values) {
    return val
      .map((row, idx) => {
        const parts = Object.entries(row.values || {}).map(
          ([k, text]) => `${entry.columns?.find((c) => c.id === k)?.label || k}: ${String(text)}`,
        );
        return `Entry ${idx + 1} (${parts.join("; ")})`;
      })
      .join("\n");
  }
  if (entry?.type === "ranking" && Array.isArray(val)) {
    return val.length ? val.map((item, idx) => `${idx + 1}. ${String(item)}`).join(", ") : "-";
  }
  if (entry?.type === "file" && typeof val === "object" && !Array.isArray(val)) {
    const size = val.size ? ` (${formatBytes(val.size)})` : "";
    return `${val.name || "Uploaded file"}${size}`;
  }
  return formatCellPreview(val);
}

/**
 * Opens a sanitized print/PDF preview window for one response without internal notes or signed file URLs.
 */
export function printFormResponse({ projectName, profile, fieldDefs = [] }) {
  if (typeof window === "undefined" || !profile || profile.freeAudienceLocked) return false;
  const win = window.open("", "_blank");
  if (!win) return false;
  win.opener = null;
  const doc = win.document;
  const heading = projectName || "Form response";
  doc.title = `${heading} — Response`;

  const style = doc.createElement("style");
  style.textContent =
    "body{font-family:system-ui,-apple-system,sans-serif;color:#111827;margin:32px auto;max-width:720px;padding:0 16px;line-height:1.5}" +
    "header{border-bottom:1px solid #e5e7eb;padding-bottom:16px;margin-bottom:24px}" +
    "h1{font-size:20px;margin:0 0 6px}" +
    ".meta{color:#4b5563;font-size:13px;margin:2px 0}" +
    "dl{display:grid;gap:14px;margin:0}" +
    ".row{border-bottom:1px solid #f3f4f6;padding-bottom:12px}" +
    "dt{font-size:12px;font-weight:600;color:#4b5563;margin-bottom:4px}" +
    "dd{margin:0;font-size:14px;white-space:pre-wrap;overflow-wrap:anywhere}" +
    "h2{font-size:14px;margin:24px 0 12px;color:#374151}" +
    "@media print{body{margin:16px}}";
  doc.head.replaceChildren(style);

  const header = doc.createElement("header");
  const titleEl = doc.createElement("h1");
  titleEl.textContent = heading;
  header.appendChild(titleEl);

  const respondentLine = doc.createElement("p");
  respondentLine.className = "meta";
  const parts = [
    profile.email || "Anonymous respondent",
    profile.submissionStatus || "COMPLETED",
    profile.createdAt ? new Date(profile.createdAt).toLocaleString() : "",
  ].filter(Boolean);
  respondentLine.textContent = parts.join(" · ");
  header.appendChild(respondentLine);

  const tags = Array.isArray(profile.tags) ? profile.tags : [];
  const metaExtras = [
    typeof profile.qualificationScore === "number" && profile.qualificationScore !== 0
      ? `Score: ${profile.qualificationScore} pts`
      : "",
    tags.length > 0 ? `Tags: ${tags.map((t) => `#${t}`).join(", ")}` : "",
    profile.endingId ? `Ending: ${profile.endingId}` : "",
  ].filter(Boolean);
  if (metaExtras.length > 0) {
    const scoreLine = doc.createElement("p");
    scoreLine.className = "meta";
    scoreLine.textContent = metaExtras.join(" · ");
    header.appendChild(scoreLine);
  }

  const bodyNodes = [header];
  const recorded = Array.isArray(profile.customFields) ? profile.customFields : [];
  const answered = new Set(recorded.map((answer) => String(answer.id)));
  const answers = [
    ...recorded,
    ...fieldDefs
      .filter((def) => !answered.has(def.id) && !["hidden", "statement"].includes(def.type))
      .map((def) => ({ id: def.id, value: null })),
  ];
  const defMap = new Map(fieldDefs.map((def) => [def.id, def]));

  if (answers.length > 0) {
    const dl = doc.createElement("dl");
    answers.forEach((entry, idx) => {
      const def = entry?.id ? defMap.get(String(entry.id)) : null;
      const row = doc.createElement("div");
      row.className = "row";
      const dt = doc.createElement("dt");
      dt.textContent = entry?.label || def?.label || entry?.id || `Question ${idx + 1}`;
      const dd = doc.createElement("dd");
      dd.textContent = formatAnswerPlain(entry);
      if (entry.type === "signature") {
        const sig = normalizeSignature(entry.parts);
        const svg = signatureSvg(entry.parts);
        const uploadedUrl =
          sig?.method === "uploaded" && sig.file
            ? resolveUploadedSignatureUrl(sig.file, {
                responseId: profile.id,
                fieldId: entry.id,
              }) || ""
            : "";
        if (svg || uploadedUrl) {
          const img = doc.createElement("img");
          img.src = svg
            ? "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg)
            : uploadedUrl;
          img.alt = "Signature of " + String(entry.value || "respondent");
          img.style.cssText = "display:block;width:100%;max-width:600px;margin-top:8px";
          dd.appendChild(img);
        }
      }
      row.append(dt, dd);
      dl.appendChild(row);
    });
    bodyNodes.push(dl);
  }

  const hiddenEntries =
    profile.hiddenFields && typeof profile.hiddenFields === "object"
      ? Object.entries(profile.hiddenFields).filter(([, value]) => value != null && value !== "")
      : [];
  if (hiddenEntries.length > 0) {
    const hiddenHeading = doc.createElement("h2");
    hiddenHeading.textContent = "Hidden URL fields";
    const hiddenList = doc.createElement("dl");
    for (const [key, val] of hiddenEntries) {
      const row = doc.createElement("div");
      row.className = "row";
      const dt = doc.createElement("dt");
      dt.textContent = key;
      const dd = doc.createElement("dd");
      dd.textContent = String(val);
      row.append(dt, dd);
      hiddenList.appendChild(row);
    }
    bodyNodes.push(hiddenHeading, hiddenList);
  }

  doc.body.replaceChildren(...bodyNodes);
  const print = () => {
    if (!win.closed) {
      win.focus();
      win.print();
    }
  };
  if (doc.images.length)
    Promise.all(Array.from(doc.images, (img) => img.decode().catch(() => {}))).then(print);
  else print();
  return true;
}

/**
 * Displays structured form answers, tags, qualification score, and hidden URL fields
 * inside the respondent profile drawer.
 */
export function FormResponsesDrawerSection({ projectName, profile, fieldDefs = [] }) {
  const recorded = Array.isArray(profile?.customFields) ? profile.customFields : [];
  const answered = new Set(recorded.map((answer) => String(answer.id)));
  const answers = [
    ...recorded,
    ...fieldDefs
      .filter((def) => !answered.has(def.id) && !["hidden", "statement"].includes(def.type))
      .map((def) => ({ id: def.id, value: null })),
  ];
  const tags = Array.isArray(profile?.tags) ? profile.tags : [];
  const hiddenEntries =
    profile?.hiddenFields && typeof profile.hiddenFields === "object"
      ? Object.entries(profile.hiddenFields).filter(([, value]) => value != null && value !== "")
      : [];
  const defMap = new Map(fieldDefs.map((def) => [def.id, def]));
  const hasMetadata =
    profile?.submissionStatus && profile.submissionStatus !== "COMPLETED"
      ? true
      : Boolean(
          profile?.qualificationScore ||
          tags.length > 0 ||
          hiddenEntries.length > 0 ||
          profile?.endingId,
        );

  const canPrint = Boolean(profile && !profile.freeAudienceLocked);

  if (answers.length === 0 && !hasMetadata && !canPrint) return null;

  return (
    <div className="mt-6 grid gap-4 border-t border-product-border-subtle pt-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="m-0 text-sm font-semibold text-product-text-primary">
          {answers.length > 0 || hasMetadata ? "Answers" : "Response"}
        </h3>
        <div className="flex items-center gap-2">
          {profile?.submissionStatus ? (
            <Badge variant="outline">{profile.submissionStatus}</Badge>
          ) : null}
          {canPrint && (
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={() => {
                if (!printFormResponse({ projectName, profile, fieldDefs })) {
                  toast.error("Allow pop-ups to print or save this response as PDF.");
                }
              }}
            >
              Print / Save PDF
            </Button>
          )}
        </div>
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
            const def = entry?.id ? defMap.get(String(entry.id)) : null;
            return (
              <div key={`${entry?.id || idx}`} className="grid gap-1">
                <dt className="text-xs font-medium text-product-text-secondary">
                  {entry?.label || def?.label || entry?.id || `Question ${idx + 1}`}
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
