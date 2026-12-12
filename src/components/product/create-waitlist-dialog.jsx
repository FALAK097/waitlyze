"use client";

import { Add01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { checkWaitlistSlug, createWaitlistDraft } from "@/app/actions/waitLists";
import { UpgradeButton } from "@/components/shared/upgrade-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { importReport } from "@/lib/forms/portable.mjs";
import {
  getGalleryMeta,
  isTemplateId,
  listGalleryMetaByKind,
  templateKind,
} from "@/lib/templates/gallery.mjs";

import { ImportPreview } from "./forms/import-preview";

const WAITLIST_OPTIONS = listGalleryMetaByKind("WAITLIST");
const FORM_OPTIONS = listGalleryMetaByKind("FORM");

const FORM_PRESENTATIONS = [
  { id: "CONVERSATIONAL", label: "Conversational (1-by-1)" },
  { id: "MULTI_STEP", label: "Multi-step" },
  { id: "CLASSIC_FORM", label: "Classic" },
];

const TEMPLATE_LABELS = {
  "form-blank": "Blank form",
  simple: "Simple page",
  saas: "SaaS beta",
  ai: "AI product",
  mobile: "Mobile app",
  creator: "Creator / newsletter",
  community: "Community",
  event: "Event",
  commerce: "Pre-order / drop",
  developer: "Developer tool",
  podcast: "Podcast",
  restaurant: "Restaurant",
  fitness: "Fitness",
  nonprofit: "Nonprofit",
  blank: "Blank",
  "form-beta-application": "Beta application",
  "form-lead-qualification": "Lead qualification",
  "form-nps-feedback": "NPS & feedback",
  "form-contact": "Contact & inquiry",
  "form-event-registration": "Event registration",
  "form-job-application": "Job application",
};

function normalizeSlugInput(value) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "")
    .slice(0, 48);
}

function slugify(value) {
  return normalizeSlugInput(value).replace(/-+$/, "");
}

export function CreateWaitlistDialog({
  initialOpen = false,
  first = false,
  initialTemplateId = "simple",
  initialKind = null,
  initialBlueprint = null,
  workspaceId = null,
  canManageBilling = false,
}) {
  const router = useRouter();
  const [open, setOpen] = useState(initialOpen);
  const [activeBlueprint, setActiveBlueprint] = useState(initialBlueprint);
  const resolvedInitialTemplate = isTemplateId(initialBlueprint?.templateId)
    ? initialBlueprint.templateId
    : initialKind === "FORM" && !FORM_OPTIONS.some((item) => item.id === initialTemplateId)
      ? "form-blank"
      : isTemplateId(initialTemplateId)
        ? initialTemplateId
        : "simple";
  const resolvedInitialKind =
    initialKind === "FORM" || initialKind === "WAITLIST"
      ? initialKind
      : templateKind(resolvedInitialTemplate);

  const [kind, setKind] = useState(resolvedInitialKind);
  const [templateId, setTemplateId] = useState(resolvedInitialTemplate);
  const [presentationMode, setPresentationMode] = useState(() => {
    const meta = getGalleryMeta(resolvedInitialTemplate);
    if (meta?.presentationMode === "Multi-step") return "MULTI_STEP";
    if (meta?.presentationMode === "Classic") return "CLASSIC_FORM";
    return resolvedInitialKind === "FORM" ? "CONVERSATIONAL" : "LANDING_PAGE";
  });

  const [name, setName] = useState(initialBlueprint?.campaignName || "");
  const [description, setDescription] = useState(initialBlueprint?.campaignDescription || "");
  const [slug, setSlug] = useState(initialBlueprint?.suggestedSlug || "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initialBlueprint?.suggestedSlug));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [blueprintUnavailable, setBlueprintUnavailable] = useState(false);
  const [upgradeNeeded, setUpgradeNeeded] = useState(false);
  const [slugStatus, setSlugStatus] = useState({ state: "idle", message: "" });
  const [creationKey, setCreationKey] = useState(
    () => initialBlueprint?.creationKey || crypto.randomUUID(),
  );

  const [source, setSource] = useState({ format: "json", source: "" });
  const importing = kind === "FORM" && templateId === "import";
  const report = useMemo(
    () => (importing ? importReport(source.format, source.source) : null),
    [source, importing],
  );
  const suggestedSlug = useMemo(() => slugify(name), [name]);
  const currentSlug = slugTouched ? slug : suggestedSlug;
  const slugHint =
    name.trim() && slugify(currentSlug).length < 3
      ? "Enter an address with at least 3 letters or numbers."
      : "";

  const availableTemplates = kind === "FORM" ? FORM_OPTIONS : WAITLIST_OPTIONS;

  function selectKind(nextKind) {
    if (nextKind === kind || busy) return;
    setKind(nextKind);
    setError("");
    setUpgradeNeeded(false);
    if (nextKind === "FORM") {
      if (templateKind(templateId) !== "FORM") {
        setTemplateId("form-blank");
      }
      setPresentationMode("CLASSIC_FORM");
    } else {
      if (templateKind(templateId) !== "WAITLIST") {
        setTemplateId("simple");
      }
      setPresentationMode("LANDING_PAGE");
    }
  }

  function selectTemplate(nextTemplateId) {
    setTemplateId(nextTemplateId);
    const meta = getGalleryMeta(nextTemplateId);
    if (kind === "FORM" && meta?.presentationMode) {
      if (meta.presentationMode === "Multi-step") setPresentationMode("MULTI_STEP");
      else if (meta.presentationMode === "Classic") setPresentationMode("CLASSIC_FORM");
      else setPresentationMode("CONVERSATIONAL");
    }
  }

  useEffect(() => {
    const publicSlug = slugify(currentSlug);
    if (publicSlug.length < 3) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const result = await checkWaitlistSlug(publicSlug);
        if (active)
          setSlugStatus({
            state: result.available ? "available" : "taken",
            message: result.message,
          });
      } catch {
        if (active) setSlugStatus({ state: "idle", message: "Availability could not be checked." });
      }
    }, 350);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [currentSlug]);

  async function clearPendingBlueprintCookie(id) {
    try {
      await fetch(`/api/tools/blueprint?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    } catch {
      // Best-effort cookie dismissal
    }
  }

  async function dismissBlueprint() {
    const idToClear = activeBlueprint?.id;
    setActiveBlueprint(null);
    setBlueprintUnavailable(false);
    setError("");
    setCreationKey(crypto.randomUUID());
    if (idToClear) {
      await clearPendingBlueprintCookie(idToClear);
    }
  }

  async function submit(event) {
    event.preventDefault();
    const publicSlug = slugify(currentSlug);
    if ((importing && !report.valid) || busy || !name.trim() || publicSlug.length < 3) return;
    setBusy(true);
    setError("");
    setBlueprintUnavailable(false);
    setUpgradeNeeded(false);
    try {
      const result = await createWaitlistDraft({
        name: name.trim(),
        description: description.trim(),
        publicSlug,
        creationKey,
        templateId: importing ? "form-blank" : templateId,
        importSource: importing ? source : undefined,
        kind,
        presentationMode,
        blueprintId: activeBlueprint?.id || null,
        showReferrals: activeBlueprint?.showReferrals,
      });
      if (result?.ok) {
        setCreationKey(crypto.randomUUID());
        router.push(`/waitlists/${result.id}`);
        return;
      }
      setError(result?.message || "We couldn't create the project. Try again.");
      setBlueprintUnavailable(result?.code === "BLUEPRINT_UNAVAILABLE");
      setUpgradeNeeded(result?.code === "PLAN_UPGRADE_REQUIRED");
      if (result?.field === "publicSlug")
        setSlugStatus({ state: "taken", message: result.message });
    } catch {
      setError("We couldn't create the project. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function changeOpen(next) {
    if (busy) return;
    setOpen(next);
    if (!next && !activeBlueprint) {
      setCreationKey(crypto.randomUUID());
      setDescription("");
      setError("");
      setBlueprintUnavailable(false);
      setUpgradeNeeded(false);
    }
  }

  const routePrefix = kind === "FORM" ? "waitlyze.com/f/" : "waitlyze.com/w/";

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger render={<Button size="md" />}>
        <HugeiconsIcon icon={Add01Icon} aria-hidden="true" />
        {first ? "Create your first project" : "New project"}
      </DialogTrigger>
      <DialogContent className="max-h-screen overflow-y-auto sm:max-w-xl" showCloseButton={!busy}>
        <div className="grid min-w-0 gap-5 p-2">
          <div className="[&_[data-slot=dialog-description]]:max-w-ch55 grid min-w-0 gap-1.5 pr-8 [&_[data-slot=dialog-description]]:leading-relaxed [&_[data-slot=dialog-title]]:text-xl [&_[data-slot=dialog-title]]:tracking-tight">
            <DialogTitle>
              {activeBlueprint ? "Create project from Launch Lab" : "Create a new project"}
            </DialogTitle>
            <DialogDescription>
              {activeBlueprint
                ? `Prefilled from ${activeBlueprint.toolTitle}. Confirm your details below. Drafts stay private until published.`
                : "What do you want to create?"}
            </DialogDescription>
          </div>

          {!activeBlueprint && (
            <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Project type">
              <button
                type="button"
                role="radio"
                aria-checked={kind === "WAITLIST"}
                disabled={busy}
                onClick={() => selectKind("WAITLIST")}
                className={`cursor-pointer rounded-xl border p-3.5 text-left transition-colors ${
                  kind === "WAITLIST"
                    ? "border-product-text-primary bg-product-bg-inset"
                    : "border-product-border-subtle bg-product-bg-surface hover:border-product-text-secondary/50"
                }`}
              >
                <span className="block text-sm font-semibold text-product-text-primary">
                  Waitlist
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-product-text-secondary">
                  Collect signups and reward referrals.
                </span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={kind === "FORM"}
                disabled={busy}
                onClick={() => selectKind("FORM")}
                className={`cursor-pointer rounded-xl border p-3.5 text-left transition-colors ${
                  kind === "FORM"
                    ? "border-product-text-primary bg-product-bg-inset"
                    : "border-product-border-subtle bg-product-bg-surface hover:border-product-text-secondary/50"
                }`}
              >
                <span className="block text-sm font-semibold text-product-text-primary">Form</span>
                <span className="mt-1 block text-xs leading-relaxed text-product-text-secondary">
                  Ask questions and collect responses.
                </span>
              </button>
            </div>
          )}

          {activeBlueprint && (
            <div className="grid gap-2 rounded-lg border border-product-border-subtle bg-product-bg-inset p-3.5 text-left">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-caption font-semibold text-product-text-primary">
                  Blueprint from {activeBlueprint.toolTitle}
                </span>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-product-bg-surface px-2 py-0.5 font-product-mono text-micro text-product-text-secondary">
                    Template: {templateId}
                  </span>
                  <button
                    type="button"
                    onClick={dismissBlueprint}
                    disabled={busy}
                    className="text-micro font-medium text-product-text-secondary underline underline-offset-4 hover:text-product-text-primary"
                  >
                    Start blank
                  </button>
                </div>
              </div>
              {activeBlueprint.summaryBullets?.length > 0 && (
                <ul className="grid list-disc gap-1 pl-4 text-caption text-product-text-secondary">
                  {activeBlueprint.summaryBullets.slice(0, 4).map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <form className="grid min-w-0 gap-4" onSubmit={submit}>
            {!activeBlueprint && (
              <div className="grid gap-2">
                <Label htmlFor="new-project-template">Starter template</Label>
                <select
                  id="new-project-template"
                  value={templateId}
                  disabled={busy}
                  onChange={(event) => selectTemplate(event.target.value)}
                  className="h-11 w-full min-w-0 rounded-md border border-product-border-subtle bg-product-bg-surface px-3 text-sm text-product-text-primary"
                >
                  {kind === "FORM" && <option value="import">Import questions</option>}
                  {availableTemplates.map((item) => (
                    <option key={item.id} value={item.id}>
                      {TEMPLATE_LABELS[item.id] || item.id} — {item.useCase}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {importing && (
              <ImportPreview
                workspaceId={workspaceId}
                value={source}
                onChange={setSource}
                report={report}
              />
            )}
            {kind === "FORM" && !importing && (
              <div className="grid gap-2">
                <span className="text-caption font-semibold">Presentation style</span>
                <div className="grid grid-cols-3 gap-2">
                  {FORM_PRESENTATIONS.map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      disabled={busy}
                      onClick={() => setPresentationMode(mode.id)}
                      className={`min-h-10 cursor-pointer rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors ${
                        presentationMode === mode.id
                          ? "border-product-text-primary bg-product-bg-inset text-product-text-primary"
                          : "border-product-border-subtle bg-product-bg-surface text-product-text-secondary hover:text-product-text-primary"
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid gap-2 [&_input]:h-11 [&_input]:text-body [&_label]:text-caption [&_label]:font-semibold">
              <Label htmlFor="new-waitlist-name">
                {kind === "FORM" ? "Form name" : "Waitlist name"}
              </Label>
              <Input
                id="new-waitlist-name"
                autoComplete="off"
                maxLength={120}
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  if (!slugTouched)
                    setSlugStatus({ state: "checking", message: "Checking availability…" });
                }}
                placeholder={kind === "FORM" ? "Beta Cohort Application" : "Atlas early access"}
                required
                disabled={busy}
              />
            </div>

            <div className="grid gap-2 [&_input]:h-11 [&_input]:text-body [&_label]:text-caption [&_label]:font-semibold">
              <div className="flex items-center justify-between">
                <Label htmlFor="new-waitlist-description">Description</Label>
                <span className="text-caption text-product-text-secondary">Optional</span>
              </div>
              <Input
                id="new-waitlist-description"
                autoComplete="off"
                maxLength={500}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="A short summary for your dashboard"
                disabled={busy}
              />
            </div>

            <div className="grid gap-2 [&_label]:text-caption [&_label]:font-semibold">
              <Label htmlFor="new-waitlist-slug">Public address</Label>
              <InputGroup className="h-11">
                <InputGroupAddon className="shrink-0 whitespace-nowrap">
                  {routePrefix}
                </InputGroupAddon>
                <InputGroupInput
                  id="new-waitlist-slug"
                  autoComplete="off"
                  maxLength={48}
                  value={currentSlug}
                  onChange={(event) => {
                    setSlugTouched(true);
                    const nextSlug = normalizeSlugInput(event.target.value);
                    setSlug(nextSlug);
                    setSlugStatus(
                      slugify(nextSlug).length >= 3
                        ? { state: "checking", message: "Checking availability…" }
                        : { state: "idle", message: "" },
                    );
                  }}
                  placeholder={kind === "FORM" ? "beta-application" : "atlas"}
                  required
                  disabled={busy}
                  aria-describedby={
                    error
                      ? "new-waitlist-error"
                      : slugHint
                        ? "new-waitlist-slug-hint"
                        : slugStatus.message
                          ? "new-waitlist-slug-status"
                          : undefined
                  }
                  aria-invalid={!!error || slugStatus.state === "taken"}
                  className="min-w-0"
                />
              </InputGroup>
              {slugHint && (
                <p id="new-waitlist-slug-hint" className="text-caption text-product-text-secondary">
                  {slugHint}
                </p>
              )}
              {!slugHint && slugStatus.message && (
                <p
                  id="new-waitlist-slug-status"
                  className={
                    slugStatus.state === "available"
                      ? "text-caption text-product-success-text"
                      : slugStatus.state === "taken"
                        ? "text-caption text-product-danger-text"
                        : "text-caption text-product-text-secondary"
                  }
                  aria-live="polite"
                >
                  {slugStatus.message}
                </p>
              )}
            </div>

            {error && (
              <div className="-mt-1 grid gap-2" id="new-waitlist-error" role="alert">
                <p className="text-caption leading-relaxed text-product-danger-text">{error}</p>
                {blueprintUnavailable && (
                  <Button
                    type="button"
                    variant="product-outline"
                    size="sm"
                    onClick={dismissBlueprint}
                  >
                    Continue with blank draft
                  </Button>
                )}
                {upgradeNeeded && (
                  <UpgradeButton
                    label="Upgrade to Pro"
                    feature="Unlimited waitlists and forms"
                    workspaceId={workspaceId}
                    canManageBilling={canManageBilling}
                    size="md"
                    className="justify-self-stretch"
                  />
                )}
              </div>
            )}

            <div className="flex justify-end pt-2">
              <Button
                type="submit"
                size="lg"
                disabled={
                  busy ||
                  (importing && !report.valid) ||
                  !name.trim() ||
                  slugify(currentSlug).length < 3 ||
                  slugStatus.state !== "available"
                }
              >
                {busy
                  ? "Creating…"
                  : importing
                    ? "Create unpublished draft"
                    : kind === "FORM"
                      ? "Create form"
                      : "Create waitlist"}
                {!busy && <HugeiconsIcon icon={ArrowRight01Icon} aria-hidden="true" />}
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
