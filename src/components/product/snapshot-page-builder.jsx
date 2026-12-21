"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Add01Icon,
  AlignLeftIcon,
  Analytics01Icon,
  ArrowDown01Icon,
  ArrowUp01Icon,
  ArrowUpRight01Icon,
  CheckListIcon,
  Copy01Icon,
  Delete02Icon,
  DragDropIcon,
  FlowchartIcon,
  FormIcon,
  GiftIcon,
  HelpCircleIcon,
  Image01Icon,
  Message01Icon,
  MonitorIcon,
  Mouse02Icon,
  Navigation01Icon,
  Redo02Icon,
  Rocket01Icon,
  SmartphoneIcon,
  StarIcon,
  Undo02Icon,
  UserMultiple02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { SignupForm } from "@/app/(forms)/w/[slug]/signup-form";
import { ColorPicker } from "@/components/reui/color-picker";
import { UpgradeButton } from "@/components/shared/upgrade-button";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { FontPicker } from "@/components/ui/font-picker";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { assessPublishReadiness } from "@/lib/campaigns/publish-readiness.mjs";
import { brandContrastIssues } from "@/lib/color/contrast.mjs";
import { formPageSnapshot } from "@/lib/forms/page-snapshot.mjs";
import {
  BLOCK_TYPES,
  createSection,
  listTemplates,
  snapshotTemplate,
  templateSnapshotSchema,
} from "@/lib/templates/catalog.mjs";
import { findUnchangedStarterCopy } from "@/lib/templates/starter-copy.mjs";
import { cn } from "@/lib/utils";

import { defaultGroup } from "./forms/field-settings";
import { LogicRulesEditor } from "./forms/logic-rules-editor";
import { QuestionOutline, QuestionPicker, StudioPanel } from "./forms/question-studio";
import { ImageUploadField } from "./image-upload-field";
import { PublishAndShare } from "./publish-and-share";
import { BlockInspector } from "./snapshot-block-inspector";
import { Toggle } from "./snapshot-editor-fields";
import { FormPanel, FIELD_TYPES, makeFieldId } from "./snapshot-editor-form-panel";
import { SnapshotStatusEditor } from "./snapshot-status-editor";
import {
  StatusPagePreview,
  WaitlistPageContent,
  WaitlistSignupPreview,
} from "./waitlist-page-content";

const clone = (value) => structuredClone(value);
const canonical = (value) =>
  Array.isArray(value)
    ? value.map(canonical)
    : value && typeof value === "object"
      ? Object.fromEntries(
          Object.keys(value)
            .sort()
            .map((key) => [key, canonical(value[key])]),
        )
      : value;
const equal = (a, b) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
const names = Object.fromEntries(BLOCK_TYPES.map((block) => [block.type, block.label]));
const blockIcons = {
  hero: Rocket01Icon,
  form: FormIcon,
  navigation: Navigation01Icon,
  features: CheckListIcon,
  steps: FlowchartIcon,
  logos: StarIcon,
  stats: Analytics01Icon,
  testimonials: Message01Icon,
  faq: HelpCircleIcon,
  media: Image01Icon,
  signupCount: UserMultiple02Icon,
  referralRewards: GiftIcon,
  cta: Mouse02Icon,
  footer: AlignLeftIcon,
};
const blockGroups = BLOCK_TYPES.reduce((groups, block) => {
  (groups[block.category] ??= []).push(block);
  return groups;
}, {});
const templates = listTemplates();

function SortableBlockRow({ section, selected, disabled, onSelect, onDuplicate, onRemove }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: section.id,
    disabled,
  });
  return (
    <div
      className={cn(
        "sortable-block-row group relative flex items-center gap-1 rounded-lg data-[selected=true]:bg-product-bg-inset",
        isDragging && "z-10 bg-product-bg-surface opacity-80 shadow-md",
      )}
      data-selected={selected}
      ref={setNodeRef}
      style={{
        "--sortable-transform": CSS.Transform.toString(transform),
        "--sortable-transition": transition,
      }}
    >
      <Button
        {...attributes}
        {...listeners}
        aria-label={`Drag ${names[section.type]} block`}
        size="builder-drag-handle"
        type="button"
        variant="builder-drag-handle"
      >
        <HugeiconsIcon icon={DragDropIcon} size={15} aria-hidden="true" />
      </Button>
      <span className="flex size-7 shrink-0 items-center justify-center rounded-md text-product-text-muted group-data-[selected=true]:bg-product-bg-surface group-data-[selected=true]:text-product-text-primary">
        <HugeiconsIcon icon={blockIcons[section.type]} size={15} aria-hidden="true" />
      </span>
      <Button
        aria-pressed={selected}
        className="text-left"
        size="builder-selection"
        type="button"
        variant="product-option"
        onClick={onSelect}
      >
        <span className="truncate">{names[section.type]}</span>
      </Button>
      <div className="hidden items-center pr-1 group-focus-within:flex group-hover:flex group-data-[selected=true]:flex [@media(hover:none)]:flex">
        <Button
          aria-label="Duplicate"
          className="size-11"
          size="icon-lg"
          type="button"
          variant="product-ghost"
          onClick={onDuplicate}
        >
          <HugeiconsIcon icon={Copy01Icon} size={14} aria-hidden="true" />
        </Button>
        <Button
          aria-label="Remove"
          className="size-11"
          size="icon-lg"
          type="button"
          variant="product-ghost"
          onClick={onRemove}
        >
          <HugeiconsIcon icon={Delete02Icon} size={14} aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}

function TemplatePreview({ template }) {
  const hero = template.snapshot.sections.find((section) => section.type === "hero");
  const visibleBlocks = template.snapshot.sections.filter((section) => section.visible).slice(0, 4);
  return (
    <div
      aria-hidden="true"
      className="border-product-border flex aspect-video flex-col overflow-hidden rounded-lg border bg-(--template-bg) p-3 text-(--template-text)"
      style={{
        "--template-accent": template.snapshot.brand.accentColor,
        "--template-bg": template.snapshot.brand.pageBackground,
        "--template-text": template.snapshot.brand.textColor,
      }}
    >
      <div className="flex items-center justify-between">
        <span className="h-1.5 w-9 rounded-full bg-(--template-text) opacity-80" />
        <span className="h-1.5 w-5 rounded-full bg-(--template-accent)" />
      </div>
      <div className="flex flex-1 flex-col justify-center gap-1.5 py-2">
        <span className="max-w-32 truncate text-micro leading-none font-semibold">
          {hero?.heading || template.name}
        </span>
        <span className="h-1 w-20 rounded-full bg-(--template-text) opacity-25" />
        <span className="h-1 w-14 rounded-full bg-(--template-text) opacity-15" />
        <span className="mt-1 h-2.5 w-16 rounded-sm bg-(--template-accent)" />
      </div>
      <div className="flex gap-1">
        {visibleBlocks.map((section) => (
          <span
            className="h-1 flex-1 rounded-full bg-(--template-text) opacity-15"
            key={section.id}
          />
        ))}
      </div>
    </div>
  );
}

export function SnapshotPageBuilder({
  waitList,
  saveDraftPage,
  replaceInvalidDraftPage,
  publishPage,
  pausePage,
  rollbackPage,
  canPublish,
  canManageBilling = false,
  workspaceId = null,
  publicationOrigin,
  turnstileConfigured,
  customerEmailSenderConnected = true,
}) {
  const router = useRouter();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const [snapshot, setSnapshot] = useState(waitList.templateSnapshot);
  const [version, setVersion] = useState(waitList.templateRevision);
  const [replacement, setReplacement] = useState(waitList.snapshotReplacement);
  const [surface, setSurface] = useQueryState(
    "tab",
    parseAsStringLiteral(["page", "status", "publish"]).withDefault("page"),
  );
  const isForm = waitList.kind === "FORM";
  const previewSnapshot = isForm ? formPageSnapshot(snapshot, waitList.name || "") : snapshot;
  const previewHeading = previewSnapshot.sections.find((s) => s.type === "form")?.heading || "";
  const formPreview = (showPreviewTrace) => (
    <SignupForm
      preview
      showPreviewTrace={showPreviewTrace}
      kind="FORM"
      formConfig={snapshot.form}
      statusPage={snapshot.statusPage}
      brand={snapshot.brand}
      pageHeading={previewHeading}
      showReferrals={false}
    />
  );

  const [panel, setPanel] = useState(isForm ? "questions" : "blocks");
  const [questionId, setQuestionId] = useState(waitList.initialQuestion || null);
  const fields = snapshot.form.customFields || [];
  const contactCount =
    Number(snapshot.form.collectEmail !== false && snapshot.form.submissionPolicy !== "anonymous") +
    Number(!!(snapshot.form.collectPhone || snapshot.form.requirePhone));
  const questionCount = fields.length + contactCount;
  const active = fields.find((f) => f.id === questionId) || fields[0];
  const [drawer, setDrawer] = useState(null);
  const [collapsed, setCollapsedState] = useState({ left: false, right: false });
  useLayoutEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("waitlyze:builder:panels:v1"));
      if (stored && typeof stored.left === "boolean" && typeof stored.right === "boolean")
        setCollapsedState(stored);
    } catch {
      /* Storage may be unavailable in private browsing. */
    }
  }, []);
  const setCollapsed = useCallback(
    (next) => {
      const value = typeof next === "function" ? next(collapsed) : next;
      setCollapsedState(value);
      try {
        localStorage.setItem("waitlyze:builder:panels:v1", JSON.stringify(value));
      } catch {
        /* Keep the current session usable. */
      }
    },
    [collapsed],
  );
  const [width, setWidth] = useState(0);
  const studio = useRef(null),
    leftTrigger = useRef(null),
    rightTrigger = useRef(null);
  useLayoutEffect(() => {
    const node = studio.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(node);
    return () => observer.disconnect();
  }, [surface]);
  const leftDrawer = width < 808;
  const rightDrawer = width < 1100;

  function openSettings() {
    setCollapsed((prev) => ({ ...prev, right: false }));
    setDrawer(rightDrawer ? "right" : null);
  }
  function selectQuestion(id) {
    setQuestionId(id);
    setDrawer(null);
    setMobileMode("edit");
    setRightPanel("properties");
  }

  const [rightPanel, setRightPanel] = useState("properties");
  const [addOpen, setAddOpen] = useState(false);
  const [mobileMode, setMobileMode] = useState("edit");
  const editing = panel === "questions" && mobileMode === "edit";

  const [selectedId, setSelectedId] = useState(waitList.templateSnapshot.sections[0]?.id);
  const [previewViewport, setPreviewViewport] = useState("desktop");
  const [statusState, setStatusState] = useState("confirmed");
  const [statusViewport, setStatusViewport] = useState("desktop");
  const [pendingTemplate, setPendingTemplate] = useState(null);
  const [dirty, setDirty] = useState(false),
    [saving, setSaving] = useState(false),
    [hydrated, setHydrated] = useState(false);
  const [message, setMessage] = useState("Saved"),
    [error, setError] = useState(""),
    [announcement, setAnnouncement] = useState(""),
    [conflict, setConflict] = useState(null);
  const [undoCount, setUndoCount] = useState(0),
    [redoCount, setRedoCount] = useState(0),
    [publishing, setPublishing] = useState(false);
  const [publishReviewOpen, setPublishReviewOpen] = useState(false),
    [publishConfirmed, setPublishConfirmed] = useState(false);
  const undoStack = useRef([]),
    redoStack = useRef([]),
    snapshotRef = useRef(snapshot),
    versionRef = useRef(version),
    dirtyRef = useRef(false),
    conflictRef = useRef(null),
    inFlightRef = useRef(false),
    saveAgainRef = useRef(false);
  const canvasRef = useRef(null);
  const scrollRestoreRef = useRef(null);
  const storageKey = `waitlyze:page:${waitList.id}`;
  useLayoutEffect(() => {
    snapshotRef.current = snapshot;
    versionRef.current = version;
    dirtyRef.current = dirty;
    conflictRef.current = conflict;
    if (scrollRestoreRef.current != null && canvasRef.current) {
      canvasRef.current.scrollTop = scrollRestoreRef.current;
      scrollRestoreRef.current = null;
    }
  }, [snapshot, version, dirty, conflict]);
  const applySnapshot = useCallback(
    (next) => {
      const parsed = templateSnapshotSchema.safeParse(next);
      if (!parsed.success) {
        const firstIssue =
          parsed.error.issues.find((item) => item.code === "custom") || parsed.error.issues[0];
        setError(firstIssue?.message || "Review the page content.");
        return false;
      }
      if (equal(snapshotRef.current, next)) return true;
      undoStack.current.push(clone(snapshotRef.current));
      if (undoStack.current.length > 100) undoStack.current.shift();
      redoStack.current = [];
      setUndoCount(undoStack.current.length);
      setRedoCount(0);
      snapshotRef.current = clone(next);
      setSnapshot(clone(next));
      dirtyRef.current = true;
      setDirty(true);
      setMessage("Unsaved changes");
      setError("");
      try {
        sessionStorage.setItem(
          storageKey,
          JSON.stringify({ revision: versionRef.current, snapshot: next }),
        );
      } catch {
        setError(
          "This browser could not keep a recovery copy. Keep this tab open until the page says Saved.",
        );
      }
      return true;
    },
    [storageKey],
  );
  const flush = useCallback(async () => {
    if (replacement || !dirtyRef.current || conflictRef.current) return;
    if (inFlightRef.current) {
      saveAgainRef.current = true;
      return;
    }
    inFlightRef.current = true;
    setSaving(true);
    const sent = clone(snapshotRef.current);
    try {
      const result = await saveDraftPage(waitList.id, versionRef.current, sent);
      if (result?.conflict) {
        setConflict({ revision: result.revision, snapshot: result.snapshot });
        setError("A newer version was saved elsewhere. Choose which version to keep.");
        setMessage("Review changes");
        return;
      }
      if (!result?.ok) {
        setError(result?.message || "Could not save just now. Your edits remain in this tab.");
        setMessage("Not saved");
        return;
      }
      versionRef.current = result.revision;
      setVersion(result.revision);
      if (equal(snapshotRef.current, sent)) {
        const saved = result.snapshot || sent;
        snapshotRef.current = saved;
        setSnapshot(saved);
        dirtyRef.current = false;
        setDirty(false);
        setMessage("Saved");
      } else saveAgainRef.current = true;
      setError("");
      try {
        sessionStorage.setItem(
          storageKey,
          JSON.stringify({ revision: result.revision, snapshot: snapshotRef.current }),
        );
      } catch {
        /* saved on server */
      }
    } catch {
      setError("Could not save just now. Your edits remain in this tab.");
      setMessage("Not saved");
    } finally {
      inFlightRef.current = false;
      setSaving(false);
      if (saveAgainRef.current) {
        saveAgainRef.current = false;
        window.setTimeout(() => void flush(), 0);
      }
    }
  }, [storageKey, replacement, saveDraftPage, waitList.id]);
  useEffect(() => {
    try {
      const stored = JSON.parse(sessionStorage.getItem(storageKey) || "null");
      const parsed = templateSnapshotSchema.safeParse(stored?.snapshot);
      if (
        stored &&
        Number.isSafeInteger(stored.revision) &&
        parsed.success &&
        !equal(parsed.data, waitList.templateSnapshot)
      ) {
        snapshotRef.current = clone(parsed.data);
        setSnapshot(clone(parsed.data));
        dirtyRef.current = true;
        setDirty(true);
        setMessage("Recovered unsaved edits");
        if (!waitList.snapshotReplacement && stored.revision !== waitList.templateRevision)
          setConflict({ revision: waitList.templateRevision, snapshot: waitList.templateSnapshot });
      }
    } catch {
      setError("The last saved version is loaded; a browser recovery copy could not be read.");
    }
    setHydrated(true);
  }, [
    storageKey,
    waitList.templateRevision,
    waitList.templateSnapshot,
    waitList.snapshotReplacement,
  ]);
  useEffect(() => {
    if (replacement || !hydrated || !dirty || conflict) return;
    const timer = window.setTimeout(() => void flush(), 700);
    return () => window.clearTimeout(timer);
  }, [dirty, conflict, hydrated, flush, replacement]);
  const undo = () => {
    const previous = undoStack.current.pop();
    if (!previous) return;
    redoStack.current.push(clone(snapshotRef.current));
    setUndoCount(undoStack.current.length);
    setRedoCount(redoStack.current.length);
    snapshotRef.current = previous;
    setSnapshot(previous);
    dirtyRef.current = true;
    setDirty(true);
    setMessage("Unsaved changes");
  };
  const redo = () => {
    const next = redoStack.current.pop();
    if (!next) return;
    undoStack.current.push(clone(snapshotRef.current));
    setUndoCount(undoStack.current.length);
    setRedoCount(redoStack.current.length);
    snapshotRef.current = next;
    setSnapshot(next);
    dirtyRef.current = true;
    setDirty(true);
    setMessage("Unsaved changes");
  };
  const resolveConflict = (choice) => {
    const saved = templateSnapshotSchema.parse(conflict.snapshot);
    const next = choice === "saved" ? clone(saved) : clone(snapshotRef.current);
    versionRef.current = conflict.revision;
    setVersion(conflict.revision);
    setConflict(null);
    conflictRef.current = null;
    snapshotRef.current = next;
    setSnapshot(next);
    const changed = !equal(next, saved);
    dirtyRef.current = changed;
    setDirty(changed);
    setError("");
    setMessage(changed ? "Saving your version…" : "Saved");
  };
  const updateSection = (next) =>
    applySnapshot({
      ...snapshot,
      sections: snapshot.sections.map((section) => (section.id === next.id ? next : section)),
    });
  const selected = snapshot.sections.find((section) => section.id === selectedId);
  const addBlock = (type) => {
    if (snapshot.sections.length >= 24) {
      setError("A page can have up to 24 blocks.");
      return;
    }
    const block = createSection(type);
    const sections = [...snapshot.sections];
    const selectedIndex = sections.findIndex((section) => section.id === selectedId);
    sections.splice(selectedIndex < 0 ? sections.length : selectedIndex + 1, 0, block);
    applySnapshot({ ...snapshot, sections });
    setSelectedId(block.id);
    setPanel("blocks");
    setAnnouncement(`${names[type]} block added.`);
  };
  const removeBlock = (target) => {
    const id = typeof target === "string" ? target : selectedId;
    const section = snapshot.sections.find((item) => item.id === id);
    if (!section) return;
    const sections = snapshot.sections.filter((item) => item.id !== id);
    if (applySnapshot({ ...snapshot, sections })) {
      setSelectedId((current) =>
        sections.some((item) => item.id === current) ? current : sections[0]?.id,
      );
      setAnnouncement(`${names[section.type]} block removed.`);
    }
  };
  const duplicateBlock = (target) => {
    const id = typeof target === "string" ? target : selectedId;
    const section = snapshot.sections.find((item) => item.id === id);
    if (!section || snapshot.sections.length >= 24) return;
    const copy = { ...clone(section), id: `block-${crypto.randomUUID()}` };
    const at = snapshot.sections.findIndex((item) => item.id === id);
    const sections = [...snapshot.sections];
    sections.splice(at + 1, 0, copy);
    applySnapshot({ ...snapshot, sections });
    setSelectedId(copy.id);
    setAnnouncement(`${names[section.type]} block duplicated.`);
  };
  const moveBlock = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= snapshot.sections.length) return;
    const sections = [...snapshot.sections];
    [sections[index], sections[target]] = [sections[target], sections[index]];
    applySnapshot({ ...snapshot, sections });
    setAnnouncement(
      `${names[sections[target].type]} block moved ${direction < 0 ? "up" : "down"}.`,
    );
  };
  const finishBlockDrag = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    const from = snapshot.sections.findIndex((section) => section.id === active.id);
    const to = snapshot.sections.findIndex((section) => section.id === over.id);
    if (from < 0 || to < 0) return;
    const sections = arrayMove(snapshot.sections, from, to);
    if (applySnapshot({ ...snapshot, sections }))
      setAnnouncement(`${names[sections[to].type]} block moved to position ${to + 1}.`);
  };
  const renderBlockToolbar = (section) => {
    const index = snapshot.sections.findIndex((item) => item.id === section.id);
    return (
      <div className="absolute top-2 left-2 z-10 hidden items-center gap-0.5 rounded-lg border border-product-border-subtle bg-product-bg-surface p-1 shadow-canvas group-focus-within:flex group-hover:flex group-data-[selected=true]:flex">
        <span className="rounded-md bg-product-accent-solid px-2 py-1 text-micro font-semibold text-product-text-primary">
          {names[section.type]}
        </span>
        <Button
          type="button"
          size="builder-toolbar"
          variant="builder-toolbar"
          aria-label="Move up"
          disabled={index <= 0}
          onClick={() => moveBlock(index, -1)}
        >
          <HugeiconsIcon icon={ArrowUp01Icon} size={14} aria-hidden="true" />
        </Button>
        <Button
          type="button"
          size="builder-toolbar"
          variant="builder-toolbar"
          aria-label="Move down"
          disabled={index >= snapshot.sections.length - 1}
          onClick={() => moveBlock(index, 1)}
        >
          <HugeiconsIcon icon={ArrowDown01Icon} size={14} aria-hidden="true" />
        </Button>
        <Button
          type="button"
          size="builder-toolbar"
          variant="builder-toolbar"
          aria-label="Duplicate"
          onClick={() => duplicateBlock(section.id)}
        >
          <HugeiconsIcon icon={Copy01Icon} size={14} aria-hidden="true" />
        </Button>
        <Button
          type="button"
          size="builder-toolbar"
          variant="builder-toolbar"
          aria-label="Remove"
          onClick={() => removeBlock(section.id)}
        >
          <HugeiconsIcon icon={Delete02Icon} size={14} aria-hidden="true" />
        </Button>
      </div>
    );
  };
  const updateRoot = (rootKey, value) =>
    applySnapshot({ ...snapshot, [rootKey]: { ...snapshot[rootKey], ...value } });
  const formProps = {
    projectId: waitList.id,
    form: snapshot.form,
    kind: waitList.kind,
    canPartialSubmissions: Boolean(waitList.canPartialSubmissions),
    privateUploadsAvailable: waitList.privateUploadsAvailable,
    maxUploadMb: waitList.maxUploadMb ?? 10,
    update: (value) => updateRoot("form", value),
  };
  const picker = (
    <QuestionPicker
      types={[
        { id: "contact-email", label: "Contact email address" },
        { id: "yesno", label: "Yes / No", disabled: fields.length >= 60 },
        ...FIELD_TYPES.map((type) => ({
          ...type,
          disabled: fields.length >= 60 && type.id !== "phone",
        })),
      ]}
      onAdd={(choice) => {
        if (choice === "contact-email" || choice === "phone") {
          updateRoot(
            "form",
            choice === "contact-email"
              ? {
                  collectEmail: true,
                  submissionPolicy:
                    snapshot.form.submissionPolicy === "anonymous"
                      ? "allow_multiple"
                      : snapshot.form.submissionPolicy,
                }
              : { collectPhone: true },
          );
          setCollapsed((prev) => ({ ...prev, left: false }));
          if (leftDrawer) setDrawer("left");
          requestAnimationFrame(() => {
            const node = document.getElementById(
              "contact-" + (choice === "contact-email" ? "email" : choice),
            );
            if (node) {
              node.open = true;
              node.scrollIntoView({ block: "nearest" });
              node.querySelector("input")?.focus();
            }
          });
          return;
        }
        if (fields.length >= 60) return;
        const type = choice === "yesno" ? "select" : choice;
        const id = makeFieldId("q");
        const field = {
          id,
          label: "New question",
          dateLimit: ["date", "time", "daterange"].includes(type) ? "future" : undefined,
          type,
          ...(type === "matrix"
            ? {
                matrixRows: [
                  { id: "row-1", label: "First statement" },
                  { id: "row-2", label: "Second statement" },
                ],
              }
            : {}),
          required: false,
          description: "",
          placeholder: "",
          step: fields.at(-1)?.step || 1,
          options:
            choice === "yesno"
              ? ["Yes", "No"]
              : ["select", "multiselect"].includes(type)
                ? ["Option 1", "Option 2"]
                : type === "ranking"
                  ? ["Option 1", "Option 2", "Option 3"]
                  : [],
          allowedMimeTypes: [],
          maxFileSizeMb: Math.min(10, formProps.maxUploadMb),
          paramName: type === "hidden" ? id : "",
          consentUrl: "",
          consentLinkLabel: "",
          ...(type === "group" ? { group: defaultGroup() } : {}),
          ...(type === "rating"
            ? { min: 1, max: 5 }
            : type === "scale"
              ? { min: 1, max: 5, lowLabel: "Not at all", highLabel: "Extremely" }
              : type === "nps"
                ? { min: 0, max: 10 }
                : {}),
        };
        if (type === "matrix") field.options = ["Disagree", "Neutral", "Agree"];
        updateRoot("form", { customFields: [...fields, field] });
        selectQuestion(id);
      }}
    />
  );
  const onKeyDown = (event) => {
    if (
      !(event.metaKey || event.ctrlKey) ||
      event.altKey ||
      event.target.closest?.("input,textarea,select,[contenteditable=true]")
    )
      return;
    if (event.key.toLowerCase() === "z") {
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
    } else if (event.key.toLowerCase() === "y") {
      event.preventDefault();
      redo();
    }
  };
  const publish = async () => {
    if (replacement || dirty || saving || conflict || publishing || !publishConfirmed) return;
    setPublishing(true);
    try {
      const result = await publishPage(waitList.id, version);
      if (!result?.ok) {
        setError(result?.message || "Could not publish this page.");
        return;
      }
      setMessage(result.unchanged ? "Already live" : "Published");
      setAnnouncement(
        result.unchanged ? "Already live." : isForm ? "Form published." : "Waitlist published.",
      );
      setPublishReviewOpen(false);
      router.refresh();
    } finally {
      setPublishing(false);
    }
  };
  const lifecycle = async (action) => {
    if (replacement || dirty || saving || conflict || publishing) return;
    setPublishing(true);
    try {
      const result = await action(waitList.id);
      if (!result?.ok) {
        setError(result?.message || "Could not update publication.");
        return;
      }
      if (result.snapshot) {
        const restored = templateSnapshotSchema.parse(result.snapshot);
        versionRef.current = result.templateRevision;
        setVersion(result.templateRevision);
        snapshotRef.current = clone(restored);
        setSnapshot(clone(restored));
        setDirty(false);
        dirtyRef.current = false;
        try {
          sessionStorage.setItem(
            storageKey,
            JSON.stringify({ revision: result.templateRevision, snapshot: restored }),
          );
        } catch {
          /* restored on server */
        }
      }
      router.refresh();
    } finally {
      setPublishing(false);
    }
  };
  const acceptReplacement = async () => {
    if (saving || !replacement) return;
    setSaving(true);
    const sent = clone(snapshotRef.current);
    try {
      const result = await replaceInvalidDraftPage(waitList.id, versionRef.current, sent);
      if (!result?.ok) {
        setError(
          result?.conflict
            ? "The saved page changed. Reload before accepting a replacement."
            : result?.message || "Could not replace this page. Try again.",
        );
        return;
      }
      versionRef.current = result.revision;
      setVersion(result.revision);
      const changed = !equal(snapshotRef.current, sent);
      if (!changed) {
        snapshotRef.current = result.snapshot;
        setSnapshot(result.snapshot);
      }
      dirtyRef.current = changed;
      setDirty(changed);
      setReplacement(false);
      setMessage(changed ? "Unsaved changes" : "Saved");
      setError("");
      try {
        sessionStorage.setItem(
          storageKey,
          JSON.stringify({ revision: result.revision, snapshot: snapshotRef.current }),
        );
      } catch {
        /* saved on server */
      }
      router.refresh();
    } catch {
      setError("Could not replace this page. Try again.");
    } finally {
      setSaving(false);
    }
  };
  const applyTemplate = (templateId) => {
    const template = snapshotTemplate(templateId);
    scrollRestoreRef.current = canvasRef.current?.scrollTop ?? null;
    const next = {
      ...template,
      brand: {
        ...template.brand,
        logo: snapshot.brand.logo,
        favicon: snapshot.brand.favicon,
        showPoweredBy: snapshot.brand.showPoweredBy,
      },
      form: isForm
        ? {
            ...template.form,
            lifecycle: snapshot.form.lifecycle,
            doubleOptIn: snapshot.form.doubleOptIn,
            verification: snapshot.form.verification,
          }
        : snapshot.form,
      statusPage: isForm ? template.statusPage : snapshot.statusPage,
      seo: snapshot.seo,
      // Template switches restyle the page but must never reset rewards config.
      rewards: snapshot.rewards ?? template.rewards,
    };
    if (applySnapshot(next)) {
      setSelectedId(next.sections[0].id);
      if (isForm) {
        selectQuestion(next.form.customFields[0]?.id);
        setPanel("questions");
      }
      setAnnouncement(`${templateId} template applied. Review the draft before publishing.`);
      toast.success("Template applied to your draft.");
    }
  };
  const applyTemplateStyle = (templateId) => {
    const template = templates.find((item) => item.id === templateId);
    if (!template) return;
    scrollRestoreRef.current = canvasRef.current?.scrollTop ?? null;
    const brand = {
      ...clone(template.snapshot.brand),
      logo: snapshot.brand.logo,
      favicon: snapshot.brand.favicon,
      showPoweredBy: snapshot.brand.showPoweredBy,
    };
    if (applySnapshot({ ...snapshot, brand })) {
      setAnnouncement(`${template.name} style applied. Page content was preserved.`);
      toast.success("Style applied. Your questions were kept.");
    }
  };
  const unchangedStarterCopy =
    isForm && snapshot.form.presentationMode !== "landing"
      ? []
      : findUnchangedStarterCopy(snapshot);
  const hasUpdates =
    waitList.status !== "PUBLISHED" || waitList.publishedTemplateRevision !== version;
  const readiness = useMemo(
    () =>
      assessPublishReadiness(snapshot, {
        isForm,
        publishedSnapshot: waitList.publishedSnapshot,
        showReferrals: waitList.showReferrals,
        turnstileConfigured,
        customerEmailSenderConnected,
      }),
    [
      snapshot,
      isForm,
      waitList.publishedSnapshot,
      waitList.showReferrals,
      turnstileConfigured,
      customerEmailSenderConnected,
    ],
  );
  const goToFix = (fix) => {
    if (!fix) return;
    if (fix.surface === "email-sender") {
      router.push(
        waitList.workspaceId
          ? `/settings?section=integrations&workspaceId=${encodeURIComponent(waitList.workspaceId)}`
          : "/settings?section=integrations",
      );
      return;
    }
    if (fix.surface === "referrals") {
      router.push(`/projects/${waitList.id}/settings?section=referral`);
      return;
    }
    if (fix.surface === "seo") {
      void setSurface("publish");
      return;
    }
    if (fix.surface === "logic") {
      void setSurface("page");
      setPanel(isForm ? "questions" : "blocks");
      if (!isForm)
        setSelectedId(
          snapshot.sections.find((section) => section.type === "form" || section.showForm)?.id,
        );
      setRightPanel(isForm ? "logic" : "properties");
      openSettings();
      return;
    }
    if (fix.surface === "design") {
      setMobileMode("preview");
      void setSurface("page");
      setRightPanel("design");
      openSettings();
      return;
    }
    void setSurface(fix.surface || "page");
    if (fix.panel) setPanel(fix.panel);
  };

  return (
    // Delegated undo/redo shortcuts for every control inside the studio.
    <section className={"min-w-0"} onKeyDown={onKeyDown}>
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
      <header className="flex min-h-14 flex-wrap items-center gap-x-5 gap-y-2 px-2 pb-3 max-md:pt-2">
        <nav
          aria-label="Builder surfaces"
          className="flex min-w-0 flex-1 gap-5.5 overflow-x-auto max-md:basis-full max-sm:justify-between max-sm:gap-1"
        >
          {[
            ["page", isForm ? "Form" : "Page"],
            ["status", isForm ? "Endings" : "After signup"],
            ["publish", "Share"],
          ].map(([id, label]) => (
            <Button
              key={id}
              type="button"
              aria-pressed={surface === id}
              onClick={() => void setSurface(id)}
              variant="filter"
              size="filter"
            >
              {label}
            </Button>
          ))}
        </nav>
        <div className="flex flex-1 items-center justify-end gap-1 max-md:order-2 max-md:w-full max-md:flex-wrap max-md:justify-start [&>*]:shrink-0">
          <span
            className="text-micro text-product-text-secondary max-sm:sr-only"
            role="status"
            aria-live="polite"
          >
            {saving ? "Saving…" : message}
          </span>
          <TooltipProvider>
            <div className="flex items-center gap-1">
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Undo"
                      onClick={undo}
                      disabled={!undoCount}
                    />
                  }
                >
                  <HugeiconsIcon icon={Undo02Icon} size={18} aria-hidden="true" />
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  Undo <kbd data-slot="kbd">⌘Z</kbd>
                </TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Redo"
                      onClick={redo}
                      disabled={!redoCount}
                    />
                  }
                >
                  <HugeiconsIcon icon={Redo02Icon} size={18} aria-hidden="true" />
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  Redo <kbd data-slot="kbd">⌘⇧Z</kbd>
                </TooltipContent>
              </Tooltip>
            </div>
          </TooltipProvider>
          {waitList.status !== "DRAFT" && waitList.publicSlug && (
            <Link
              className={buttonVariants({ variant: "outline", size: "sm" })}
              href={`/${waitList.kind === "FORM" ? "f" : "w"}/${waitList.publicSlug}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              View live
              <HugeiconsIcon icon={ArrowUpRight01Icon} size={14} aria-hidden="true" />
            </Link>
          )}
          {canPublish && hasUpdates && (
            <Button
              size="sm"
              onClick={() => {
                setPublishConfirmed(false);
                setPublishReviewOpen(true);
              }}
              disabled={replacement || dirty || saving || !!conflict}
            >
              {"Publish"}
            </Button>
          )}
        </div>
      </header>
      {replacement && (
        <div
          className="mx-2 mb-3 grid gap-3 rounded-lg bg-product-danger-bg px-3 py-2.5 text-caption text-product-danger-text"
          role="alert"
        >
          <p>
            The saved page could not be read. This is a replacement preview. Autosave is paused
            until you accept replacing the saved page.
          </p>
          <Button size="sm" disabled={saving} onClick={() => void acceptReplacement()}>
            Accept and save replacement
          </Button>
        </div>
      )}
      {error && (
        <div
          className="mx-2 mb-3 flex items-center gap-2.5 rounded-lg bg-product-danger-bg px-3 py-2.5 text-caption text-product-danger-text [&>span]:mr-auto"
          role="alert"
        >
          <span>{error}</span>
          {conflict ? (
            <>
              <Button size="sm" variant="outline" onClick={() => resolveConflict("saved")}>
                Use saved
              </Button>
              <Button size="sm" onClick={() => resolveConflict("mine")}>
                Keep mine
              </Button>
            </>
          ) : (
            dirty &&
            !replacement && (
              <Button size="sm" variant="outline" onClick={() => void flush()}>
                Retry
              </Button>
            )
          )}
        </div>
      )}
      {surface === "status" && (
        <div className="hidden items-center gap-1 border-t border-product-border-subtle bg-product-bg-surface p-2 max-[680px]:flex">
          {[
            ["edit", "Edit"],
            ["preview", "Preview"],
          ].map(([id, label]) => (
            <Button
              key={id}
              type="button"
              variant="product-segment"
              size="builder-mobile-segment"
              aria-pressed={mobileMode === id}
              onClick={() => setMobileMode(id)}
            >
              {label}
            </Button>
          ))}
        </div>
      )}
      {surface === "page" && (
        <>
          <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-1 border-y border-product-border-subtle bg-product-bg-surface p-2">
            <Button
              ref={leftTrigger}
              variant="ghost"
              size="sm"
              aria-expanded={leftDrawer ? drawer === "left" : !collapsed.left}
              onClick={() =>
                leftDrawer
                  ? setDrawer("left")
                  : setCollapsed({ ...collapsed, left: !collapsed.left })
              }
            >
              Outline
            </Button>
            {panel === "questions" && (
              <div className="flex gap-1 rounded-lg bg-product-bg-inset p-1 max-sm:gap-0 max-sm:p-0">
                {["edit", "preview"].map((mode) => (
                  <Button
                    key={mode}
                    size="sm"
                    variant="product-segment-surface"
                    aria-pressed={mobileMode === mode}
                    onClick={() => setMobileMode(mode)}
                  >
                    {mode === "edit" ? "Edit" : "Preview"}
                  </Button>
                ))}
              </div>
            )}
            <Button
              ref={rightTrigger}
              variant="ghost"
              size="sm"
              aria-expanded={rightDrawer ? drawer === "right" : !collapsed.right}
              onClick={() =>
                rightDrawer
                  ? setDrawer("right")
                  : setCollapsed({ ...collapsed, right: !collapsed.right })
              }
            >
              {panel === "questions" ? "Settings" : "Inspector"}
            </Button>
          </div>
          <div
            ref={studio}
            className="flex h-studio min-h-0 overflow-hidden bg-product-bg-inset max-[1180px]:h-studio-compact"
          >
            <StudioPanel
              side="left"
              trigger={leftTrigger}
              drawer={leftDrawer}
              collapsed={collapsed.left}
              open={drawer === "left"}
              close={() => setDrawer(null)}
            >
              <div
                className={cn(
                  "sticky top-0 z-2 grid grid-cols-2 gap-1 bg-product-bg-surface p-2.5",
                  isForm &&
                    snapshot.form.presentationMode === "landing" &&
                    "[&>button:first-child]:col-span-2",
                )}
              >
                {[
                  ...(isForm ? [["questions", "Questions"]] : []),
                  ...(!isForm || snapshot.form.presentationMode === "landing"
                    ? [["blocks", "Blocks"]]
                    : []),
                  ["templates", "Templates"],
                ].map(([id, label]) => (
                  <Button
                    key={id}
                    type="button"
                    variant="product-segment"
                    size="builder-panel-segment"
                    aria-pressed={panel === id}
                    onClick={() => {
                      setPanel(id);
                      setRightPanel("properties");
                      setMobileMode("edit");
                    }}
                  >
                    {label}
                  </Button>
                ))}
              </div>
              {panel === "questions" && (
                <QuestionOutline
                  update={formProps.update}
                  form={snapshot.form}
                  active={active?.id}
                  select={selectQuestion}
                >
                  {snapshot.form.presentationMode === "multistep" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="mb-2"
                      disabled={
                        fields.length >= 60 || Math.max(1, ...fields.map((f) => f.step || 1)) >= 30
                      }
                      onClick={() => {
                        const step = Math.max(1, ...fields.map((f) => f.step || 1)) + 1;
                        const id = makeFieldId("q");
                        updateRoot("form", {
                          customFields: [
                            ...fields,
                            {
                              id,
                              label: "New question",
                              type: "text",
                              required: false,
                              description: "",
                              placeholder: "",
                              options: [],
                              step,
                              allowedMimeTypes: [],
                              maxFileSizeMb: 10,
                              paramName: "",
                              consentUrl: "",
                              consentLinkLabel: "",
                            },
                          ],
                        });
                        selectQuestion(id);
                        setAnnouncement(`Step ${step} added. Edit its first question.`);
                      }}
                    >
                      Add step
                    </Button>
                  )}
                  {picker}
                </QuestionOutline>
              )}
              {panel === "blocks" && (
                <>
                  <div className="px-2.5 pt-1 pb-4">
                    <DndContext
                      collisionDetection={closestCenter}
                      sensors={sensors}
                      onDragEnd={finishBlockDrag}
                    >
                      <SortableContext
                        items={snapshot.sections.map((section) => section.id)}
                        strategy={verticalListSortingStrategy}
                      >
                        {snapshot.sections.map((section) => (
                          <SortableBlockRow
                            disabled={!!conflict || !!replacement}
                            key={section.id}
                            section={section}
                            selected={selectedId === section.id}
                            onDuplicate={() => duplicateBlock(section.id)}
                            onRemove={() => removeBlock(section.id)}
                            onSelect={() => {
                              setSelectedId(section.id);
                              setRightPanel("properties");
                              openSettings();
                            }}
                          />
                        ))}
                      </SortableContext>
                    </DndContext>
                  </div>
                  <div className="border-t border-product-border-subtle px-4 pt-3.5 pb-6">
                    <Button type="button" className="w-full" onClick={() => setAddOpen(true)}>
                      <HugeiconsIcon icon={Add01Icon} size={16} aria-hidden="true" />
                      Add block
                    </Button>
                  </div>
                  <Dialog open={addOpen} onOpenChange={setAddOpen}>
                    <DialogContent className="flex max-h-screen flex-col sm:max-w-3xl">
                      <DialogTitle>Add a block</DialogTitle>
                      <DialogDescription>
                        New blocks are inserted after your current selection.
                      </DialogDescription>
                      <div className="no-scrollbar grid min-h-0 flex-1 gap-5 overflow-y-auto">
                        {Object.entries(blockGroups)
                          .map(([category, blocks]) => [
                            category,
                            blocks.filter(
                              (b) =>
                                !isForm || !["signupCount", "referralRewards"].includes(b.type),
                            ),
                          ])
                          .filter(([, blocks]) => blocks.length)
                          .map(([category, blocks]) => (
                            <div className="grid gap-1.5" key={category}>
                              <p className="text-micro font-semibold tracking-widest text-product-text-secondary uppercase">
                                {category}
                              </p>
                              <div className="grid gap-1.5 sm:grid-cols-2">
                                {blocks.map((block) => (
                                  <Button
                                    key={block.type}
                                    type="button"
                                    variant="builder-block"
                                    size="builder-block"
                                    onClick={() => {
                                      addBlock(block.type);
                                      setAddOpen(false);
                                    }}
                                  >
                                    <HugeiconsIcon
                                      aria-hidden="true"
                                      className="mt-0.5 shrink-0 text-product-text-secondary"
                                      icon={blockIcons[block.type]}
                                      size={16}
                                    />
                                    <span className="grid gap-0.5">
                                      <span className="text-caption font-semibold text-product-text-primary">
                                        {block.label}
                                      </span>
                                      <span className="text-micro leading-relaxed text-product-text-secondary">
                                        {block.description}
                                      </span>
                                    </span>
                                  </Button>
                                ))}
                              </div>
                            </div>
                          ))}
                      </div>
                    </DialogContent>
                  </Dialog>
                </>
              )}
              {panel === "templates" && (
                <div className="grid gap-3 px-3 pt-1 pb-6">
                  <p className="px-1 text-micro leading-relaxed text-product-text-secondary">
                    Use style changes colors and typography. Replace page applies the template’s
                    content and layout. Both can be undone.
                  </p>
                  {templates
                    .filter((t) => (t.kind === "FORM") === isForm)
                    .map((template) => (
                      <div
                        className="shadow-panel grid gap-2 rounded-xl border border-product-border-subtle bg-product-bg-surface p-2"
                        key={template.id}
                      >
                        <TemplatePreview template={template} />
                        <div className="grid gap-0.5 px-0.5">
                          <strong className="text-caption text-product-text-primary">
                            {template.name}
                            {snapshot.templateId === template.id && (
                              <span className="ml-2 text-micro font-semibold tracking-widest text-product-success-text uppercase">
                                Current structure
                              </span>
                            )}
                          </strong>
                          <span className="text-micro leading-relaxed text-product-text-secondary">
                            {template.description}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <Button
                            className="h-8"
                            size="sm"
                            type="button"
                            variant="outline"
                            onClick={() => applyTemplateStyle(template.id)}
                          >
                            Use style
                          </Button>
                          <Button
                            className="h-8"
                            size="sm"
                            type="button"
                            variant="ghost"
                            onClick={() => setPendingTemplate(template)}
                          >
                            Replace page
                          </Button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </StudioPanel>
            <main className="min-w-0 flex-1 overflow-auto px-3 pb-9 sm:px-7">
              <div className="flex min-h-14 flex-wrap items-center justify-end gap-2 py-2 text-caption text-product-text-secondary">
                {editing && (
                  <span className="mr-auto font-medium max-sm:hidden">
                    {questionCount} {questionCount === 1 ? "question" : "questions"}
                  </span>
                )}
                {editing ? (
                  active && (leftDrawer || collapsed.left) && picker
                ) : (
                  <>
                    <TooltipProvider>
                      <div className="flex items-center gap-0.5">
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <Button
                                type="button"
                                aria-label="Desktop preview"
                                aria-pressed={previewViewport === "desktop"}
                                variant="product-segment-surface"
                                size="preview-viewport"
                                onClick={() => setPreviewViewport("desktop")}
                              />
                            }
                          >
                            <HugeiconsIcon icon={MonitorIcon} size={18} aria-hidden="true" />
                          </TooltipTrigger>
                          <TooltipContent side="bottom">Desktop</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <Button
                                type="button"
                                aria-label="Mobile preview"
                                aria-pressed={previewViewport === "mobile"}
                                variant="product-segment-surface"
                                size="preview-viewport"
                                onClick={() => setPreviewViewport("mobile")}
                              />
                            }
                          >
                            <HugeiconsIcon icon={SmartphoneIcon} size={18} aria-hidden="true" />
                          </TooltipTrigger>
                          <TooltipContent side="bottom">Mobile</TooltipContent>
                        </Tooltip>
                      </div>
                    </TooltipProvider>
                  </>
                )}
              </div>
              {editing ? (
                <div className="mx-auto grid max-w-2xl gap-3">
                  {active ? (
                    <>
                      <FormPanel {...formProps} focusId={active.id} onSelect={selectQuestion} />
                      <div className="flex items-center justify-between gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={!leftDrawer && fields.indexOf(active) === 0}
                          onClick={() =>
                            leftDrawer
                              ? setDrawer("left")
                              : selectQuestion(fields[fields.indexOf(active) - 1].id)
                          }
                        >
                          {leftDrawer ? "Back" : "Previous"}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            leftDrawer || fields.at(-1) === active
                              ? setMobileMode("preview")
                              : selectQuestion(fields[fields.indexOf(active) + 1].id)
                          }
                        >
                          {leftDrawer || fields.at(-1) === active ? "Done" : "Next question"}
                        </Button>
                      </div>
                    </>
                  ) : (
                    <div className="grid justify-items-center gap-4 py-14">
                      <strong>
                        {contactCount
                          ? "Edit contact details in Questions or add another question."
                          : "Add your first question"}
                      </strong>
                      {(leftDrawer || collapsed.left) && picker}
                    </div>
                  )}
                </div>
              ) : (
                <div
                  className="max-w-canvas w-full canvas-zoom overflow-auto rounded-xl bg-white shadow-canvas data-[viewport=mobile]:mx-auto data-[viewport=mobile]:w-mobile-canvas data-[viewport=mobile]:max-w-full"
                  data-viewport={previewViewport}
                  ref={canvasRef}
                  style={{ "--canvas-zoom": previewViewport === "mobile" ? 0.85 : 0.72 }}
                >
                  <WaitlistPageContent
                    snapshot={previewSnapshot}
                    name={waitList.name}
                    previewViewport={previewViewport}
                    hideCounts={snapshot.rewards?.hideCounts === true}
                    forcePoweredBy={!waitList.canRemoveBranding}
                    renderSignupForm={
                      isForm
                        ? () => formPreview(true)
                        : () => <WaitlistSignupPreview form={snapshot.form} />
                    }
                    interactive={!isForm || snapshot.form.presentationMode === "landing"}
                    selectedBlockId={selectedId}
                    onBlockSelect={(id) => {
                      setSelectedId(id);
                      setRightPanel("properties");
                      openSettings();
                    }}
                    renderBlockToolbar={renderBlockToolbar}
                  />
                </div>
              )}
            </main>
            <StudioPanel
              side="right"
              drawer={rightDrawer}
              trigger={rightTrigger}
              collapsed={collapsed.right}
              open={drawer === "right"}
              close={() => setDrawer(null)}
            >
              <div
                className={cn(
                  "sticky top-0 z-2 grid gap-1 bg-product-bg-surface p-2.5",
                  panel === "questions" ? "grid-cols-3" : "grid-cols-2",
                )}
              >
                {[
                  ["properties", panel === "questions" ? "Form" : "Properties"],
                  ...(panel === "questions" ? [["logic", "Logic"]] : []),
                  ["design", "Design"],
                ].map(([id, label]) => (
                  <Button
                    key={id}
                    type="button"
                    variant="product-segment"
                    size="builder-panel-segment"
                    aria-pressed={rightPanel === id}
                    onClick={() => {
                      setRightPanel(id);
                      if (id === "design") setMobileMode("preview");
                    }}
                  >
                    {label}
                  </Button>
                ))}
              </div>
              {panel === "questions" && rightPanel !== "design" ? (
                <div className="p-3 pt-1">
                  {rightPanel === "logic" ? (
                    <LogicRulesEditor
                      fields={fields}
                      rules={snapshot.form.logicRules}
                      hiddenFields={snapshot.form.hiddenFields}
                      endingScreens={snapshot.form.endingScreens}
                      onChange={(logicRules) => updateRoot("form", { logicRules })}
                      onSelect={selectQuestion}
                    />
                  ) : (
                    <FormPanel {...formProps} settingsOnly />
                  )}
                </div>
              ) : rightPanel === "properties" ? (
                <BlockInspector
                  section={selected}
                  update={updateSection}
                  form={snapshot.form}
                  kind={waitList.kind || "WAITLIST"}
                  canPartialSubmissions={Boolean(waitList.canPartialSubmissions)}
                  maxUploadMb={waitList.maxUploadMb ?? 10}
                  updateForm={(value) => updateRoot("form", value)}
                />
              ) : (
                <DesignPanel
                  brand={snapshot.brand}
                  canRemoveBranding={waitList.canRemoveBranding}
                  canManageBilling={canManageBilling}
                  workspaceId={workspaceId}
                  update={(value) => updateRoot("brand", value)}
                />
              )}
            </StudioPanel>
          </div>
        </>
      )}
      {surface === "status" && (
        <SurfaceLayout
          mobileMode={mobileMode}
          sidebar={
            <SnapshotStatusEditor
              isForm={isForm}
              status={snapshot.statusPage}
              form={snapshot.form}
              updateForm={(value) => updateRoot("form", value)}
              showReferrals={!isForm && waitList.showReferrals}
              waitListId={waitList.id}
              rewards={snapshot.rewards}
              onStatusChange={(value) => updateRoot("statusPage", value)}
              onRewardsChange={(value) => updateRoot("rewards", value)}
            />
          }
        >
          <div className="mx-auto w-full max-w-4xl">
            {snapshot.statusPage.postSignupBehavior === "no-change" && isForm ? (
              <div className="relative">
                <WaitlistPageContent
                  snapshot={previewSnapshot}
                  name={waitList.name}
                  renderSignupForm={() => formPreview(false)}
                />
                <div className="sticky bottom-4 mx-auto w-fit rounded-xl bg-product-text-primary px-5 py-3 text-white shadow-surface">
                  {snapshot.statusPage.toastMessage || "Response submitted."}
                </div>
              </div>
            ) : snapshot.statusPage.postSignupBehavior === "no-change" ? (
              <div className="grid min-h-140 w-full place-content-center gap-3 rounded-xl bg-white px-6 text-center shadow-surface">
                <p className="m-0 text-micro font-semibold tracking-widest text-product-text-secondary uppercase">
                  After submission
                </p>
                <h2 className="m-0 font-product-display text-2xl font-semibold tracking-tight text-product-text-primary">
                  The form stays as-is
                </h2>
                <p className="m-0 max-w-lg text-sm leading-relaxed text-product-text-secondary">
                  Visitors stay on the page after submitting.
                </p>
              </div>
            ) : (
              <>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1" role="group" aria-label="Preview state">
                    {[
                      ["confirmed", "Confirmed"],
                      ["pending", "Pending email"],
                      ["returning", "Returning visitor"],
                    ]
                      .filter(
                        ([id]) =>
                          (id !== "pending" || snapshot.form.verification) &&
                          (id !== "returning" || (!isForm && waitList.showReferrals)),
                      )
                      .map(([id, label]) => (
                        <Button
                          key={id}
                          type="button"
                          variant="product-segment-surface"
                          size="preview-state"
                          aria-pressed={statusState === id}
                          onClick={() => setStatusState(id)}
                        >
                          {label}
                        </Button>
                      ))}
                  </div>
                  <TooltipProvider>
                    <div className="flex gap-1" role="group" aria-label="Preview viewport">
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              type="button"
                              aria-label="Desktop preview"
                              variant="product-segment-surface"
                              size="preview-viewport"
                              aria-pressed={statusViewport === "desktop"}
                              onClick={() => setStatusViewport("desktop")}
                            />
                          }
                        >
                          <HugeiconsIcon icon={MonitorIcon} size={17} aria-hidden="true" />
                        </TooltipTrigger>
                        <TooltipContent side="bottom">Desktop</TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              type="button"
                              aria-label="Mobile preview"
                              variant="product-segment-surface"
                              size="preview-viewport"
                              aria-pressed={statusViewport === "mobile"}
                              onClick={() => setStatusViewport("mobile")}
                            />
                          }
                        >
                          <HugeiconsIcon icon={SmartphoneIcon} size={17} aria-hidden="true" />
                        </TooltipTrigger>
                        <TooltipContent side="bottom">Mobile</TooltipContent>
                      </Tooltip>
                    </div>
                  </TooltipProvider>
                </div>
                <div
                  className={cn(
                    "overflow-y-auto rounded-xl bg-(--wl-page) shadow-surface",
                    statusViewport === "mobile" ? "mx-auto h-160 w-full max-w-md" : "h-140 w-full",
                  )}
                  style={{ "--wl-page": snapshot.brand.pageBackground }}
                >
                  <StatusPagePreview
                    isForm={isForm}
                    snapshot={snapshot}
                    state={statusState}
                    showReferrals={!isForm && waitList.showReferrals}
                  />
                </div>
              </>
            )}
          </div>
        </SurfaceLayout>
      )}
      {surface === "publish" && (
        <div className="pt-6 pb-16">
          <PublishAndShare
            snapshot={snapshot}
            waitList={waitList}
            origin={publicationOrigin}
            readiness={readiness}
            onFix={goToFix}
            onSeoChange={(patch) => updateRoot("seo", patch)}
            pageStatus={
              waitList.status === "PUBLISHED" || waitList.publishedRevision > 1
                ? {
                    publishing,
                    canPause: waitList.status === "PUBLISHED",
                    canRollback: waitList.publishedRevision > 1,
                    onPause: () => void lifecycle(pausePage),
                    onRollback: () => void lifecycle(rollbackPage),
                  }
                : null
            }
          />
        </div>
      )}
      <Dialog open={!!pendingTemplate} onOpenChange={(open) => !open && setPendingTemplate(null)}>
        <DialogContent>
          <DialogTitle>
            {isForm ? "Replace this form?" : "Replace the blocks on this page?"}
          </DialogTitle>
          <DialogDescription>
            {pendingTemplate
              ? isForm
                ? `${pendingTemplate.name} replaces your questions, layout, ending and visual style. Your published form stays unchanged until you publish. You can undo this change.`
                : `${pendingTemplate.name} replaces your blocks, copy and visual style. Your questions and settings stay intact. You can undo this change.`
              : ""}
          </DialogDescription>
          <div className="flex items-center justify-end gap-2">
            <Button variant="outline" onClick={() => setPendingTemplate(null)}>
              Keep my page
            </Button>
            <Button
              onClick={() => {
                if (pendingTemplate) applyTemplate(pendingTemplate.id);
                setPendingTemplate(null);
              }}
            >
              Replace page
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog
        open={publishReviewOpen}
        onOpenChange={(open) => !publishing && setPublishReviewOpen(open)}
      >
        <DialogContent className="max-h-dvh overflow-y-auto">
          <DialogTitle>Ready to publish?</DialogTitle>
          <DialogDescription>
            Your saved draft becomes the public version. Future edits remain private until you
            publish again.
          </DialogDescription>
          {readiness.blockers.length > 0 && (
            <div
              className="grid gap-1 rounded-lg bg-product-warning-bg p-3 text-caption data-[tone=blocker]:bg-product-danger-bg data-[tone=blocker]:text-product-danger-text [&_span]:text-product-text-secondary data-[tone=blocker]:[&_span]:text-product-danger-text"
              data-tone="blocker"
            >
              <strong>Before you publish</strong>
              {readiness.blockers.map((blocker) => (
                <div key={blocker.id} className="flex flex-wrap gap-2">
                  <p>{blocker.detail}</p>
                  {blocker.id === "customer-email-sender-not-connected" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={dirty || saving || publishing}
                      onClick={() => {
                        setPublishConfirmed(false);
                        updateRoot("form", { verification: false, doubleOptIn: false });
                      }}
                    >
                      Turn off email confirmation
                    </Button>
                  )}
                  {blocker.fix && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setPublishReviewOpen(false);
                        goToFix(blocker.fix);
                      }}
                    >
                      {blocker.fix.label}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
          {readiness.warnings.length > 0 && (
            <div className="grid gap-1 rounded-lg bg-product-warning-bg p-3 text-caption [&_span]:text-product-text-secondary">
              <strong>
                {readiness.warnings.length} {readiness.warnings.length === 1 ? "note" : "notes"} to
                review
              </strong>
              <span>{readiness.warnings.map((warning) => warning.title).join(" · ")}</span>
            </div>
          )}
          {unchangedStarterCopy.length > 0 && readiness.warnings.length === 0 && (
            <div className="grid gap-1 rounded-lg bg-product-warning-bg p-3 text-caption [&_span]:text-product-text-secondary">
              <strong>
                Starter copy remains in {unchangedStarterCopy.length}{" "}
                {unchangedStarterCopy.length === 1 ? "place" : "places"}.
              </strong>
              <span>Keep it if it fits, or return to edit.</span>
            </div>
          )}
          <div
            className="max-h-88 canvas-zoom overflow-auto rounded-lg shadow-outline"
            style={{ "--canvas-zoom": 0.48 }}
          >
            <WaitlistPageContent
              snapshot={previewSnapshot}
              name={waitList.name}
              previewViewport="desktop"
              hideCounts={snapshot.rewards?.hideCounts === true}
              forcePoweredBy={!waitList.canRemoveBranding}
              renderSignupForm={
                isForm
                  ? () => formPreview(false)
                  : () => <WaitlistSignupPreview form={snapshot.form} />
              }
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-product-danger-text">
              {error}
            </p>
          )}
          <Toggle
            label={isForm ? "I reviewed the form." : "I reviewed the waitlist."}
            checked={publishConfirmed}
            onChange={setPublishConfirmed}
          />
          <div className={"flex items-center justify-end gap-2"}>
            <DialogClose render={<Button variant="outline" />}>Back</DialogClose>
            <Button
              disabled={
                !publishConfirmed ||
                dirty ||
                saving ||
                !!conflict ||
                publishing ||
                readiness.blockers.length > 0
              }
              onClick={() => void publish()}
            >
              {publishing
                ? "Publishing…"
                : saving || dirty
                  ? "Saving…"
                  : isForm
                    ? "Publish form"
                    : "Publish waitlist"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function SurfaceLayout({ sidebar, children, mobileMode }) {
  return (
    <div className="flex h-studio min-h-studio overflow-hidden bg-product-bg-inset max-[1180px]:h-studio-compact max-[900px]:h-auto max-[900px]:min-h-0 max-[680px]:flex-col">
      <aside
        className="w-78 shrink-0 overflow-auto border-r border-product-border-subtle bg-product-bg-surface max-[900px]:w-70 max-[680px]:w-full max-[680px]:border-r-0 max-[680px]:data-[mobile-mode=preview]:hidden"
        data-mobile-mode={mobileMode}
      >
        {sidebar}
      </aside>
      <main
        className="min-h-0 min-w-0 flex-1 overflow-y-auto p-10 max-[900px]:p-7 max-[680px]:p-3 max-[680px]:data-[mobile-mode=edit]:hidden"
        data-mobile-mode={mobileMode}
      >
        {children}
      </main>
    </div>
  );
}
function TypeSizeField({ label, value, defaultValue, onChange, min = 12, max = 160 }) {
  const id = useId();
  const shown = typeof value === "number" ? value : defaultValue;
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <InputGroup className="h-10">
        <InputGroupInput
          id={id}
          type="number"
          min={min}
          max={max}
          value={shown}
          onChange={(event) => {
            const next = Number(event.target.value);
            if (Number.isFinite(next)) onChange(Math.min(max, Math.max(min, Math.round(next))));
          }}
        />
        <InputGroupAddon align="inline-end">px</InputGroupAddon>
      </InputGroup>
    </div>
  );
}
function DesignPanel({
  brand,
  update,
  canRemoveBranding = false,
  canManageBilling = false,
  workspaceId = null,
}) {
  const poweredById = useId();
  return (
    <div className={"grid gap-4 p-4"}>
      <ImageUploadField
        label="Logo"
        hint="Shown instead of your brand name in the page header."
        value={brand.logo ?? ""}
        onChange={(logo) => update({ logo })}
        previewClassName="aspect-16/9 object-contain bg-product-bg-inset"
      />
      <ImageUploadField
        label="Favicon"
        hint="Browser-tab icon for the hosted page. Square PNG works best."
        value={brand.favicon ?? ""}
        onChange={(favicon) => update({ favicon })}
        previewClassName="aspect-square object-contain bg-product-bg-inset"
      />
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor={poweredById}>Powered by Waitlyze</Label>
        {canRemoveBranding ? (
          <Switch
            checked={brand.showPoweredBy !== false}
            id={poweredById}
            onCheckedChange={(checked) => update({ showPoweredBy: checked })}
          />
        ) : (
          <UpgradeButton
            label={canManageBilling ? "Pro" : "See Pro plans"}
            feature="Remove Waitlyze branding"
            canManageBilling={canManageBilling}
            workspaceId={workspaceId}
          />
        )}
      </div>
      <FontPicker
        label="Heading font"
        value={brand.headingFont}
        onValueChange={(headingFont) => update({ headingFont })}
      />
      <FontPicker
        label="Body font"
        value={brand.bodyFont}
        onValueChange={(bodyFont) => update({ bodyFont })}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TypeSizeField
          label="Heading size"
          value={brand.headingSize}
          defaultValue={48}
          onChange={(headingSize) => update({ headingSize })}
        />
        <TypeSizeField
          label="Body size"
          value={brand.bodySize}
          defaultValue={16}
          onChange={(bodySize) => update({ bodySize })}
        />
      </div>
      <div className="grid gap-1.5">
        <span className="text-sm font-medium">Corners</span>
        <div className="grid grid-cols-4 gap-1 rounded-lg bg-product-bg-inset p-1">
          {[
            { id: "sharp", label: "Sharp", shape: "rounded-none" },
            { id: "soft", label: "Soft", shape: "rounded-md" },
            { id: "round", label: "Round", shape: "rounded-xl" },
            { id: "pill", label: "Pill", shape: "rounded-full" },
          ].map((option) => (
            <Button
              key={option.id}
              type="button"
              aria-pressed={brand.radius === option.id}
              variant="builder-radius"
              size="builder-radius"
              onClick={() => update({ radius: option.id })}
            >
              <span
                className={cn("block size-5 border border-product-text-secondary", option.shape)}
              />
              {option.label}
            </Button>
          ))}
        </div>
      </div>
      <div className="grid gap-0.5 pt-2 [&_label]:flex [&_label]:min-h-10 [&_label]:items-center [&_label]:justify-between [&_label]:text-caption">
        {[
          ["pageBackground", "Page"],
          ["surfaceColor", "Surface"],
          ["textColor", "Text"],
          ["mutedColor", "Muted text"],
          ["accentColor", "Accent"],
          ["buttonColor", "Button"],
          ["buttonTextColor", "Button text"],
          ["inputBackground", "Input"],
          ["inputBorder", "Input border"],
          ["inputTextColor", "Input text"],
        ].map(([key, label]) => (
          <label key={key}>
            <span>{label}</span>
            <ColorPicker
              aria-label={`${label} color`}
              className="w-32"
              format="hex"
              value={brand[key]}
              onValueChange={(value) => {
                if (value) update({ [key]: value });
              }}
            />
          </label>
        ))}
      </div>
      <ContrastPanel brand={brand} update={update} />
    </div>
  );
}
function ContrastPanel({ brand, update }) {
  const issues = brandContrastIssues(brand);
  if (!issues.length)
    return (
      <p className={"m-0 text-caption leading-relaxed text-product-text-secondary"}>
        Every text and background pair meets the WCAG AA contrast minimum.
      </p>
    );
  return (
    <div className={"grid gap-2.5 border-t border-product-border-subtle pt-3.5"}>
      <p
        className={
          "block text-micro font-semibold tracking-widest text-product-text-secondary uppercase"
        }
      >
        Contrast
      </p>
      {issues.map((issue) => (
        <div
          key={issue.id}
          className="grid gap-2 rounded-lg bg-product-warning-bg p-2.5 [&_button]:justify-self-start [&_span]:text-micro [&_span]:leading-relaxed [&_span]:text-product-text-secondary [&_strong]:text-caption [&_strong]:font-semibold [&>div]:grid [&>div]:gap-0.5"
        >
          <div>
            <strong>{issue.label}</strong>
            <span>
              {issue.ratio.toFixed(2)}:1 - needs {issue.required}:1 or better.
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => update({ [issue.fix.key]: issue.fix.value })}
          >
            Use a readable colour
          </Button>
        </div>
      ))}
      <p className={"m-0 text-micro leading-relaxed text-product-text-muted"}>
        The suggested colour keeps your background and changes the text to stay legible.
      </p>
    </div>
  );
}
