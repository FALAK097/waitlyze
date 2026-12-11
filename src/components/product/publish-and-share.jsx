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
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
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
    description: "The canonical address for this waitlist.",
  },
  embed: {
    title: "Website embed",
    description: "Paste this into any site. The frame sizes itself to the form.",
  },
  api: {
    title: "API",
    description: "Collect signups straight from your own backend.",
  },
  domain: {
    title: "Custom domain",
    description: "Serve this waitlist from a domain you own.",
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
  const [previewOpen, setPreviewOpen] = useState(false);
  const [confirming, setConfirming] = useState(null);
  const isForm = waitList.kind === "FORM";
  const published =
    waitList.status === "PUBLISHED" && !!waitList.publicSlug && waitList.publishedRevision > 0;
  const hostedUrl = waitList.publicSlug
    ? `${origin}/${isForm ? "f" : "w"}/${encodeURIComponent(waitList.publicSlug)}`
    : "";
  const safeId = escapeAttribute(waitList.id);
  const safeOrigin = escapeAttribute(origin);
  const snippetByMode = {
    inline: `<div class="waitlyze-widget" data-key-id="${safeId}"><a href="${safeOrigin}" target="_blank" rel="noopener">Powered by Waitlyze</a></div>\n<script src="${safeOrigin}/js/embed.js" defer></script>`,
    modal: `<div class="waitlyze-widget" data-key-id="${safeId}" data-mode="modal" data-button-text="${isForm ? "Open form" : "Join waitlist"}"></div>\n<script src="${safeOrigin}/js/embed.js" defer></script>`,
    drawer: `<div class="waitlyze-widget" data-key-id="${safeId}" data-mode="drawer" data-button-text="${isForm ? "Open form" : "Join waitlist"}"></div>\n<script src="${safeOrigin}/js/embed.js" defer></script>`,
    fab: `<div class="waitlyze-widget" data-key-id="${safeId}" data-mode="fab" data-button-text="${isForm ? "Feedback" : "Join waitlist"}"></div>\n<script src="${safeOrigin}/js/embed.js" defer></script>`,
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
      router.push(`/waitlists/${waitList.id}/settings?section=referral`);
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
    <div className="mx-auto w-full max-w-280">
      <div className="flex items-start gap-8 max-[760px]:flex-col lg:gap-12 xl:gap-18">
        <aside className="sticky top-6 w-52.5 min-w-0 shrink-0 max-[760px]:static max-[760px]:w-full">
          <nav
            aria-label="Publish and share sections"
            className="grid gap-1 max-[760px]:grid-cols-2 max-[760px]:gap-1.5"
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

        <section className="max-w-190 min-w-0 flex-1" aria-labelledby="publish-panel-heading">
          <header className="mb-9 max-[760px]:mb-6">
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
                  description="Pause signups or bring back the previous published version."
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
                      onClick={() => setEmbedMode(id)}
                    >
                      {label}
                    </Button>
                  ))}
                </div>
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
                      src={`${origin}/forms/${encodeURIComponent(waitList.id)}`}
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
                  onClick={() => router.push(`/waitlists/${waitList.id}/settings?section=domain`)}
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
                  placeholder={waitList.name || "Your waitlist"}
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
              ? "Signups stop and visitors see the paused state until you publish again."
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
