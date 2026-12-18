"use client";

import {
  ArrowUpRight01Icon,
  CloudUploadIcon,
  CodeIcon,
  Copy01Icon,
  Link01Icon,
  LinkSquare01Icon,
  Plug01Icon,
  Search01Icon,
  Tick01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button, buttonVariants } from "@/components/ui/button";
import { ChoiceSelect } from "@/components/ui/choice-select";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Disclosure } from "@/components/ui/disclosure";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";

import { ImageUploadField } from "./image-upload-field";

const escapeAttribute = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const PREFILLABLE_TYPES = new Set([
  "text",
  "textarea",
  "number",
  "select",
  "multiselect",
  "checkbox",
  "rating",
  "scale",
  "nps",
  "date",
  "time",
  "url",
  "phone",
]);

function sanitizeTriggerSelector(raw) {
  return Array.from(String(raw || ""))
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code > 0x1f && code !== 0x7f;
    })
    .join("")
    .trim()
    .slice(0, 80);
}

function getPrefillFields(form) {
  const fields = [];
  const seen = new Set();
  const add = (item) => {
    if (!item.key || seen.has(item.key)) return;
    seen.add(item.key);
    fields.push(item);
  };
  if (form?.submissionPolicy !== "anonymous" && form?.collectEmail !== false) {
    add({
      key: "email",
      label: form?.label || "Email",
      type: "text",
      placeholder: "alex@company.com",
    });
  }
  if (form?.collectPhone === true || form?.requirePhone === true) {
    add({ key: "phone", label: "Phone number", type: "text", placeholder: "+14155550100" });
  }
  for (const item of form?.hiddenFields || []) {
    if (item?.paramName) {
      add({
        key: item.paramName,
        label: `URL · ${item.paramName}`,
        type: "text",
        placeholder: item.defaultValue || "utm_source value",
      });
    }
  }
  for (const field of form?.customFields || []) {
    if (field.type === "hidden") {
      const key = field.paramName || field.id;
      add({ key, label: `URL · ${key}`, type: "text", placeholder: "Query value" });
    } else if (PREFILLABLE_TYPES.has(field.type)) {
      add({
        key: field.paramName || field.id,
        label: field.label || field.id,
        type: field.type,
        options: field.options,
        min: field.min,
        max: field.max,
        placeholder:
          field.type === "multiselect"
            ? "Comma-separated choices"
            : field.type === "date"
              ? "YYYY-MM-DD"
              : field.type === "time"
                ? "14:30"
                : "Default value",
      });
    }
  }
  return fields;
}

const sections = [
  { id: "checklist", label: "Publish checklist", icon: CloudUploadIcon },
  { id: "page", label: "Hosted page", icon: Link01Icon },
  { id: "embed", label: "Website embed", icon: CodeIcon },
  { id: "api", label: "API", icon: Plug01Icon },
  { id: "domain", label: "Custom domain", icon: LinkSquare01Icon },
  { id: "seo", label: "SEO", icon: Search01Icon },
];

const panelCopy = {
  checklist: {
    title: "Publish checklist",
    description:
      "Fix blockers, review what changed, then push your draft live. Draft edits stay private until you publish again.",
  },
  page: {
    title: "Hosted page",
    description: "Your public link.",
  },
  embed: {
    title: "Website embed",
    description: "Paste this into any site. The frame sizes itself to the form.",
  },
  api: {
    title: "API",
    description: "Submit data from your own backend.",
  },
  domain: {
    title: "Custom domain",
    description: "Use your own domain.",
  },
  seo: {
    title: "SEO",
    description: "How this page looks in search results and when it is shared.",
  },
};

function Section({ title, description, children, action }) {
  return (
    <section className="mt-9 first:mt-0" aria-label={title}>
      <header className="mb-4 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h3 className="mb-2! text-sm! font-medium!">{title}</h3>
          {description && (
            <p className="text-sm leading-relaxed text-product-text-secondary">{description}</p>
          )}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

function CopyButton({ value, label }) {
  const { copied, copy } = useCopyToClipboard();
  async function copyValue() {
    if (await copy(value)) {
      toast.success(`${label} copied.`);
    } else {
      toast.error("Copy is unavailable. Select the text and copy it manually.");
    }
  }
  return (
    <Button type="button" variant="outline" size="sm" onClick={() => void copyValue()}>
      <HugeiconsIcon icon={copied ? Tick01Icon : Copy01Icon} aria-hidden="true" /> Copy{" "}
      {label.toLowerCase()}
    </Button>
  );
}

function ReadinessList({ items, tone, onFix }) {
  if (!items.length) return null;
  const isBlocker = tone === "blocker";
  const cardClass = isBlocker
    ? "flex flex-wrap items-start justify-between gap-4 rounded-lg bg-product-danger-bg px-3 py-2.5 text-product-danger-text transition hover:brightness-95"
    : "flex flex-wrap items-start justify-between gap-4 rounded-lg bg-product-bg-inset px-3 py-2.5 transition hover:bg-product-border-subtle";
  return (
    <ul className="mt-3 grid list-none gap-2 p-0">
      {items.map((item) => {
        const body = (
          <>
            <span className="grid min-w-0 gap-1 text-left">
              <strong className="text-sm font-semibold">{item.title}</strong>
              <span
                className={
                  isBlocker
                    ? "text-xs leading-relaxed text-inherit opacity-80"
                    : "text-xs leading-relaxed text-product-text-secondary"
                }
              >
                {item.detail}
              </span>
            </span>
            {item.fix && onFix ? (
              <span className="-my-1 -mr-1.5 self-center rounded-md px-2 py-1 text-xs font-medium group-hover:underline">
                {item.fix.label}
              </span>
            ) : null}
          </>
        );
        if (item.fix && onFix) {
          return (
            <li key={item.id}>
              <Button
                type="button"
                onClick={() => onFix(item.fix)}
                variant={isBlocker ? "product-card-danger" : "product-card-muted"}
                size="card"
              >
                {body}
              </Button>
            </li>
          );
        }
        return (
          <li key={item.id} className={cardClass}>
            {body}
          </li>
        );
      })}
    </ul>
  );
}

export function PublishAndShare({
  snapshot,
  waitList,
  origin,
  readiness,
  onFix,
  onSeoChange,
  pageStatus,
}) {
  const router = useRouter();
  const [section, setSection] = useState("checklist");
  const [embedMode, setEmbedMode] = useState("inline");
  const [embedTheme, setEmbedTheme] = useState("auto");
  const [embedButtonText, setEmbedButtonText] = useState("");
  const [embedRadius, setEmbedRadius] = useState("round");
  const [embedTrigger, setEmbedTrigger] = useState("none");
  const [embedTriggerSelector, setEmbedTriggerSelector] = useState("");
  const [prefillValues, setPrefillValues] = useState({});
  const [previewOpen, setPreviewOpen] = useState(false);
  const [confirming, setConfirming] = useState(null);
  const isForm = waitList.kind === "FORM";
  const published =
    waitList.status === "PUBLISHED" && !!waitList.publicSlug && waitList.publishedRevision > 0;
  const hostedUrl = waitList.publicSlug
    ? `${origin}/${isForm ? "f" : "w"}/${encodeURIComponent(waitList.publicSlug)}`
    : "";
  const prefillFields = getPrefillFields(snapshot?.form);
  const prefillParams = new URLSearchParams();
  for (const field of prefillFields) {
    const raw = prefillValues[field.key];
    if (typeof raw === "string" && raw.trim()) prefillParams.set(field.key, raw.trim());
  }
  const prefilledUrl =
    hostedUrl && prefillParams.size ? `${hostedUrl}?${prefillParams.toString()}` : hostedUrl;
  const safeId = escapeAttribute(waitList.id);
  const safeOrigin = escapeAttribute(origin);
  const defaultOverlayLabel =
    embedMode === "fab"
      ? isForm
        ? "Feedback"
        : "Join waitlist"
      : isForm
        ? "Open form"
        : "Join waitlist";
  const resolvedButtonLabel = embedButtonText.trim().slice(0, 40) || defaultOverlayLabel;
  const cleanedSelector = sanitizeTriggerSelector(embedTriggerSelector);
  const themeAttr = embedTheme === "auto" ? "" : ` data-theme="${escapeAttribute(embedTheme)}"`;
  const overlayAttrs = [
    `data-mode="${escapeAttribute(embedMode)}"`,
    `data-button-text="${escapeAttribute(resolvedButtonLabel)}"`,
    ...(embedTheme !== "auto" ? [`data-theme="${escapeAttribute(embedTheme)}"`] : []),
    `data-radius="${escapeAttribute(embedRadius)}"`,
    ...(embedTrigger !== "none" ? [`data-trigger="${escapeAttribute(embedTrigger)}"`] : []),
    ...(cleanedSelector ? [`data-trigger-selector="${escapeAttribute(cleanedSelector)}"`] : []),
  ].join(" ");
  const snippetByMode = {
    inline: `<div class="waitlyze-widget" data-key-id="${safeId}"${themeAttr}><a href="${safeOrigin}" target="_blank" rel="noopener">Powered by Waitlyze</a></div>\n<script src="${safeOrigin}/js/embed.js" defer></script>`,
    modal: `<div class="waitlyze-widget" data-key-id="${safeId}" ${overlayAttrs}></div>\n<script src="${safeOrigin}/js/embed.js" defer></script>`,
    drawer: `<div class="waitlyze-widget" data-key-id="${safeId}" ${overlayAttrs}></div>\n<script src="${safeOrigin}/js/embed.js" defer></script>`,
    fab: `<div class="waitlyze-widget" data-key-id="${safeId}" ${overlayAttrs}></div>\n<script src="${safeOrigin}/js/embed.js" defer></script>`,
    anyform: `<script src="${safeOrigin}/js/embed.js" defer></script>\n<script>\n  window.addEventListener("DOMContentLoaded", () => {\n    window.WaitlyzeEmbed?.wrapForm("#your-form-id", {\n      keyId: "${safeId}",\n      onSuccess: () => alert("Thanks for submitting!"),\n    });\n  });\n</script>`,
  };
  const embedCode = snippetByMode[embedMode] || snippetByMode.inline;
  const apiEndpoint = `${origin}/api/v1/sign_up`;
  const domain = waitList.customDomain;

  const handleFix = (fix) => {
    if (fix.surface === "seo") {
      setSection("seo");
      return;
    }
    if (fix.surface === "referrals") {
      router.push(`/projects/${waitList.id}/settings?section=referral`);
      return;
    }
    onFix(fix);
  };

  const runConfirmed = () => {
    if (!confirming || !pageStatus) return;
    const action = confirming;
    setConfirming(null);
    if (action === "pause") pageStatus.onPause();
    else pageStatus.onRollback();
  };

  return (
    <div className="w-full min-w-0">
      <div className="flex items-start gap-8 max-md:flex-col lg:gap-12 xl:gap-18">
        <aside className="sticky top-6 w-52.5 min-w-0 shrink-0 max-md:static max-md:w-full">
          <nav
            aria-label="Publish and share sections"
            className="grid gap-1 max-md:grid-cols-2 max-md:gap-1.5"
          >
            {sections.map(({ id, label, icon }) => (
              <Button
                key={id}
                type="button"
                aria-current={section === id ? "page" : undefined}
                onClick={() => setSection(id)}
                variant="product-ghost"
                size="navigation-item"
              >
                <HugeiconsIcon icon={icon} size={18} strokeWidth={1.5} aria-hidden="true" />
                <span>{label}</span>
              </Button>
            ))}
          </nav>
        </aside>

        <section className="min-w-0 flex-1" aria-labelledby="publish-panel-heading">
          <header className="mb-9 max-md:mb-6">
            <h2 id="publish-panel-heading" className="mb-1.5!">
              {panelCopy[section].title}
            </h2>
            <p className="text-product-text-secondary">{panelCopy[section].description}</p>
          </header>

          {section === "checklist" && (
            <>
              {readiness.blockers.length === 0 && readiness.warnings.length === 0 ? (
                <p className="m-0 text-sm leading-relaxed text-product-text-secondary">
                  This draft is ready to publish.
                </p>
              ) : (
                <>
                  {readiness.blockers.length > 0 && (
                    <ReadinessList items={readiness.blockers} tone="blocker" onFix={handleFix} />
                  )}
                  <ReadinessList items={readiness.warnings} tone="warning" onFix={handleFix} />
                </>
              )}

              {pageStatus && (
                <Section
                  title="Page status"
                  description="Pause collection or restore the previous version."
                >
                  <div className="flex flex-wrap gap-2">
                    {pageStatus.canPause && (
                      <Button
                        variant="outline"
                        onClick={() => setConfirming("pause")}
                        disabled={pageStatus.publishing}
                      >
                        Pause page
                      </Button>
                    )}
                    {pageStatus.canRollback && (
                      <Button
                        variant="ghost"
                        onClick={() => setConfirming("rollback")}
                        disabled={pageStatus.publishing}
                      >
                        Restore previous version
                      </Button>
                    )}
                  </div>
                </Section>
              )}
            </>
          )}

          {section === "page" &&
            (published && hostedUrl ? (
              <div className="grid gap-4">
                <p className="m-0 flex flex-wrap items-center gap-2 text-sm">
                  <Link
                    className="inline-flex max-w-full min-w-0 items-center gap-2 break-all underline underline-offset-4"
                    href={hostedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {hostedUrl}
                    <HugeiconsIcon icon={LinkSquare01Icon} size={16} aria-hidden="true" />
                  </Link>
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <CopyButton value={hostedUrl} label="Page link" />
                </div>
                {prefillFields.length > 0 && (
                  <Disclosure title="Build a prefilled link" variant="panel">
                    <div className="mt-3 grid gap-3">
                      <p className="m-0 text-xs leading-relaxed text-product-text-secondary">
                        Pre-populate known answers or hidden URL parameters when sharing this link.
                      </p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {prefillFields.map((field) => {
                          const inputId = `prefill-${field.key}`;
                          const currentVal = prefillValues[field.key] ?? "";
                          const updateValue = (val) =>
                            setPrefillValues((prev) => ({ ...prev, [field.key]: val }));
                          return (
                            <div key={field.key} className="grid gap-1.5">
                              <Label htmlFor={inputId}>{field.label}</Label>
                              {field.type === "multiselect" && Array.isArray(field.options) ? (
                                <div className="flex flex-wrap gap-2">
                                  {field.options.map((option) => {
                                    let selected = [];
                                    try {
                                      selected = JSON.parse(currentVal || "[]");
                                    } catch {
                                      /* Empty draft. */
                                    }
                                    return (
                                      <Button
                                        key={option}
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        aria-pressed={selected.includes(option)}
                                        onClick={() =>
                                          updateValue(
                                            JSON.stringify(
                                              selected.includes(option)
                                                ? selected.filter((v) => v !== option)
                                                : [...selected, option],
                                            ),
                                          )
                                        }
                                      >
                                        {option}
                                      </Button>
                                    );
                                  })}
                                </div>
                              ) : field.type === "select" && Array.isArray(field.options) ? (
                                <ChoiceSelect
                                  id={inputId}
                                  value={currentVal}
                                  onValueChange={updateValue}
                                  options={[
                                    { value: "", label: "Do not prefill" },
                                    ...[...new Set(field.options.filter(Boolean))].map((opt) => ({
                                      value: opt,
                                      label: opt,
                                    })),
                                  ]}
                                />
                              ) : field.type === "checkbox" ? (
                                <ChoiceSelect
                                  id={inputId}
                                  value={currentVal}
                                  onValueChange={updateValue}
                                  options={[
                                    { value: "", label: "Do not prefill" },
                                    { value: "true", label: "Checked (true)" },
                                    { value: "false", label: "Unchecked (false)" },
                                  ]}
                                />
                              ) : (
                                <Input
                                  id={inputId}
                                  type={
                                    ["number", "rating", "scale", "nps"].includes(field.type)
                                      ? "number"
                                      : "text"
                                  }
                                  value={currentVal}
                                  maxLength={200}
                                  placeholder={field.placeholder}
                                  onChange={(event) => updateValue(event.target.value)}
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>
                      <pre className="m-0 rounded-lg bg-product-bg-inset p-3 text-xs leading-relaxed break-all whitespace-pre-wrap">
                        <code>{prefilledUrl}</code>
                      </pre>
                      <div className="flex flex-wrap items-center gap-2">
                        <CopyButton value={prefilledUrl} label="Prefilled link" />
                        {prefillParams.size > 0 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setPrefillValues({})}
                          >
                            Clear values
                          </Button>
                        )}
                      </div>
                    </div>
                  </Disclosure>
                )}
              </div>
            ) : (
              <p className="m-0 text-sm leading-relaxed text-product-text-secondary">
                Publish the page to get a link you can share and an embed code for your own site.
              </p>
            ))}

          {section === "embed" &&
            (published ? (
              <div className="grid gap-4">
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Embed mode">
                  {[
                    ["inline", "Inline"],
                    ["modal", "Popup modal"],
                    ["drawer", "Side drawer"],
                    ["fab", "Floating button"],
                    ["anyform", "Existing HTML form"],
                  ].map(([id, label]) => (
                    <Button
                      key={id}
                      type="button"
                      size="sm"
                      variant={embedMode === id ? "secondary" : "ghost"}
                      aria-pressed={embedMode === id}
                      onClick={() => {
                        setEmbedMode(id);
                        setEmbedRadius(id === "fab" ? "pill" : "round");
                      }}
                    >
                      {label}
                    </Button>
                  ))}
                </div>
                {embedMode !== "anyform" && (
                  <div className="grid gap-3 rounded-xl border border-product-border-subtle bg-product-bg-surface p-3.5 sm:grid-cols-2">
                    <div className="grid gap-1.5">
                      <Label htmlFor="embed-theme-select">Theme</Label>
                      <ChoiceSelect
                        id="embed-theme-select"
                        value={embedTheme}
                        onValueChange={setEmbedTheme}
                        options={[
                          { value: "auto", label: "Auto (project default)" },
                          { value: "light", label: "Light" },
                          { value: "dark", label: "Dark" },
                        ]}
                      />
                    </div>
                    {embedMode !== "inline" && (
                      <>
                        <div className="grid gap-1.5">
                          <Label htmlFor="embed-button-label">Button label</Label>
                          <Input
                            id="embed-button-label"
                            value={embedButtonText}
                            maxLength={40}
                            placeholder={defaultOverlayLabel}
                            onChange={(event) => setEmbedButtonText(event.target.value)}
                          />
                        </div>
                        <div className="grid gap-1.5">
                          <Label htmlFor="embed-radius-select">Button corners</Label>
                          <ChoiceSelect
                            id="embed-radius-select"
                            value={embedRadius}
                            onValueChange={setEmbedRadius}
                            options={[
                              { value: "sharp", label: "Sharp" },
                              { value: "soft", label: "Soft" },
                              { value: "round", label: "Rounded (default)" },
                              { value: "pill", label: "Pill" },
                            ]}
                          />
                        </div>
                        <div className="grid gap-1.5">
                          <Label htmlFor="embed-trigger-select">Auto-open trigger</Label>
                          <ChoiceSelect
                            id="embed-trigger-select"
                            value={embedTrigger}
                            onValueChange={setEmbedTrigger}
                            options={[
                              { value: "none", label: "Manual click only" },
                              { value: "delay:5", label: "After 5s delay" },
                              { value: "scroll:50", label: "At 50% scroll" },
                              { value: "exit", label: "Exit intent" },
                            ]}
                          />
                        </div>
                        <div className="grid gap-1.5 sm:col-span-2">
                          <Label htmlFor="embed-trigger-selector">
                            Custom trigger selector (optional)
                          </Label>
                          <Input
                            id="embed-trigger-selector"
                            value={embedTriggerSelector}
                            maxLength={80}
                            placeholder="#pricing-cta"
                            onChange={(event) => setEmbedTriggerSelector(event.target.value)}
                          />
                        </div>
                      </>
                    )}
                  </div>
                )}
                <pre className="m-0 rounded-lg bg-product-bg-inset p-4 text-xs leading-relaxed break-words whitespace-pre-wrap">
                  <code>{embedCode}</code>
                </pre>
                <div className="flex flex-wrap items-center gap-2">
                  <CopyButton value={embedCode} label="Embed code" />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setPreviewOpen((open) => !open)}
                    aria-expanded={previewOpen}
                  >
                    {previewOpen ? "Hide preview" : "Preview the embed"}
                  </Button>
                </div>
                {previewOpen && (
                  <div className="overflow-hidden rounded-xl border border-product-border-subtle bg-white">
                    <iframe
                      title={`${waitList.name} form preview`}
                      src={`${origin}/forms/${encodeURIComponent(waitList.id)}${embedTheme !== "auto" ? `?theme=${encodeURIComponent(embedTheme)}` : ""}`}
                      sandbox="allow-same-origin allow-scripts allow-forms allow-popups"
                      referrerPolicy="strict-origin-when-cross-origin"
                      className="block h-96 w-full border-0"
                    />
                  </div>
                )}
                <p className="m-0 text-xs leading-relaxed text-product-text-muted">
                  Supports optional{" "}
                  <code className="font-product-mono">data-trigger="delay:5|scroll:50|exit"</code>{" "}
                  and <code className="font-product-mono">data-prefill-*</code> attributes. Referral
                  and UTM parameters forward automatically.
                </p>
              </div>
            ) : (
              <p className="m-0 text-sm leading-relaxed text-product-text-secondary">
                Publish the page to unlock the embed code.
              </p>
            ))}

          {section === "api" && (
            <div className="grid gap-4">
              <p className="m-0 flex flex-wrap items-center gap-2 text-sm">
                <code className="font-product-mono text-xs break-all">{apiEndpoint}</code>
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <CopyButton value={apiEndpoint} label="Endpoint" />
                <Link
                  className={buttonVariants({ variant: "ghost", size: "sm" })}
                  href="/docs/api/reference"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  API docs <HugeiconsIcon icon={ArrowUpRight01Icon} size={16} aria-hidden="true" />
                </Link>
                <Link
                  className={buttonVariants({ variant: "ghost", size: "sm" })}
                  href="/settings?section=api-keys"
                >
                  API keys
                </Link>
              </div>
            </div>
          )}

          {section === "domain" &&
            (domain ? (
              <div className="flex flex-wrap items-center gap-2">
                <code className="font-product-mono text-xs break-all">{domain.hostname}</code>
                <span
                  className={
                    domain.status === "ACTIVE"
                      ? "rounded-full bg-product-success-bg px-2 py-1 text-xs text-product-success-text capitalize"
                      : domain.status === "NEEDS_ATTENTION"
                        ? "rounded-full bg-product-danger-bg px-2 py-1 text-xs text-product-danger-text capitalize"
                        : "rounded-full bg-product-bg-inset px-2 py-1 text-xs text-product-text-secondary capitalize"
                  }
                >
                  {domain.status.replace(/_/g, " ").toLowerCase()}
                </span>
              </div>
            ) : (
              <div className="grid justify-items-start gap-3">
                <p className="m-0 text-sm leading-relaxed text-product-text-secondary">
                  No domain connected. Add one in settings when you want a branded address.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => router.push(`/projects/${waitList.id}/settings?section=domain`)}
                >
                  Connect a domain
                </Button>
              </div>
            ))}

          {section === "seo" && (
            <div className="grid gap-4">
              <div className="grid gap-2">
                <div className="text-sm font-medium text-product-text-primary">Page title</div>
                <Label className="sr-only" htmlFor="publish-seo-title">
                  Page title
                </Label>
                <Input
                  id="publish-seo-title"
                  value={snapshot.seo.title}
                  maxLength={70}
                  placeholder={waitList.name || "Your project"}
                  onChange={(event) => onSeoChange({ title: event.target.value })}
                />
              </div>
              <div className="grid gap-2">
                <div className="text-sm font-medium text-product-text-primary">Description</div>
                <Label className="sr-only" htmlFor="publish-seo-description">
                  Description
                </Label>
                <Input
                  id="publish-seo-description"
                  value={snapshot.seo.description}
                  maxLength={180}
                  placeholder="One sentence about what you are launching."
                  onChange={(event) => onSeoChange({ description: event.target.value })}
                />
              </div>
              <ImageUploadField
                label="Share image"
                value={snapshot.seo.image}
                onChange={(image) => onSeoChange({ image })}
                hint="Shown when someone shares the page. 1200×630 works best."
              />
              <div className="flex items-center gap-3">
                <Switch
                  id="publish-seo-indexable"
                  checked={snapshot.seo.indexable}
                  onCheckedChange={(indexable) => onSeoChange({ indexable })}
                />
                <Label className="sr-only" htmlFor="publish-seo-indexable">
                  Allow search engines to index this page
                </Label>
                <span className="text-sm text-product-text-primary">
                  Allow search engines to index this page
                </span>
              </div>
            </div>
          )}
        </section>
      </div>

      <Dialog open={confirming !== null} onOpenChange={(open) => !open && setConfirming(null)}>
        <DialogContent>
          <DialogTitle>
            {confirming === "pause" ? "Pause this page?" : "Restore the previous version?"}
          </DialogTitle>
          <DialogDescription>
            {confirming === "pause"
              ? "Visitors see a paused page until you publish again."
              : "The live page switches back to the previously published version."}
          </DialogDescription>
          <div className="mt-2 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirming(null)}>
              Cancel
            </Button>
            <Button onClick={runConfirmed}>
              {confirming === "pause" ? "Pause page" : "Restore previous version"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
