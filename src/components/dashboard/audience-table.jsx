"use client";

import {
  Cancel01Icon,
  CopyIcon,
  CircleQuestionMarkIcon,
  Download01Icon,
  Mail01Icon,
  Search01Icon,
  Tick01Icon,
  Upload01Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { importSignups } from "@/app/actions/audience-import";
import { retryFailedVerification } from "@/app/actions/verification-delivery";
import {
  FormResponsesDrawerSection,
  formatCellPreview,
} from "@/components/dashboard/form-responses-drawer";
import { ReferralReview } from "@/components/dashboard/referral-review";
import { UpgradeButton } from "@/components/shared/upgrade-button";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Disclosure } from "@/components/ui/disclosure";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { EXPORT_COLUMNS, IMPORT_TEMPLATE_CSV } from "@/lib/audience-query.mjs";
import { dashboardQueryKeys } from "@/lib/dashboard-query-keys";
import { formatProductDate } from "@/lib/product-date.mjs";
import { cn } from "@/lib/utils";

import { ApplicationReview } from "./application-review";
import { ResponseViews } from "./response-views";

const PAGE_SIZE = 25;
const EMPTY_RESULT = { data: [], total: 0, nextCursor: null, flags: null };
function projectColumns(kind) {
  return EXPORT_COLUMNS.filter((column) =>
    kind === "FORM"
      ? !["points", "referrals", "referral_code", "referred_by", "position"].includes(column.key)
      : !["submission_status", "qualification_score", "tags"].includes(column.key),
  );
}
const FILTER_OPTIONS = [
  { value: "all", label: "All entries" },
  { value: "verified", label: "Verified" },
  { value: "pending", label: "Needs confirmation" },
  { value: "completed", label: "Completed" },
  { value: "partial", label: "Partial drafts" },
  { value: "qualified", label: "Qualified" },
  { value: "disqualified", label: "Disqualified" },
  { value: "failed", label: "Email failed" },
];

function formatDate(date) {
  return formatProductDate(date);
}

function timeAgo(value) {
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return "-";
  const seconds = Math.max(0, Math.floor((Date.now() - then) / 1000));
  if (seconds < 60) return "Just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(value);
}

function countryFlag(code) {
  if (typeof code !== "string") return "";
  const clean = code.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(clean)) return "";
  return String.fromCodePoint(...[...clean].map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65));
}

function locationLabel(city, country) {
  const place = [city, country].filter(Boolean).join(", ");
  if (!place) return "-";
  const flag = countryFlag(country);
  return flag ? `${flag} ${place}` : place;
}

function deviceLabel(deviceType, agent) {
  const ua = typeof agent === "string" ? agent : "";
  const os = /iPhone|iPad|iPod/.test(ua)
    ? "iOS"
    : /Android/.test(ua)
      ? "Android"
      : /Mac OS X/.test(ua)
        ? "macOS"
        : /Windows/.test(ua)
          ? "Windows"
          : /Linux/.test(ua)
            ? "Linux"
            : "";
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\/|Opera/.test(ua)
      ? "Opera"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Chrome\//.test(ua)
          ? "Chrome"
          : /Safari\//.test(ua)
            ? "Safari"
            : "";
  const kind =
    typeof deviceType === "string" && deviceType
      ? deviceType.charAt(0).toUpperCase() + deviceType.slice(1)
      : "";
  return [kind, browser, os].filter(Boolean).join(" · ") || "Not available";
}

function SortHeaderButton({ label, active, direction, onToggle, actionLabel }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="-ml-2 gap-1 px-2 font-medium text-product-text-secondary"
      onClick={onToggle}
      aria-label={active ? actionLabel : `Sort by ${label}`}
    >
      {label} <span aria-hidden="true">{active ? (direction === "asc" ? "↑" : "↓") : "↕"}</span>
    </Button>
  );
}

export function AudienceTable({
  waitlist,
  responseId = "",
  initialQuestion = "",
  initialReviews = [],
  initialReviewsFailed = false,
  canManage = false,
  canManageBilling = false,
}) {
  const [view, setView] = useState("subscribers");
  const [query, setQuery] = useState(responseId);
  const [search, setSearch] = useState(responseId);
  const [filter, setFilter] = useState("all");
  // Single source of truth for the table filter. status/delivery are derived
  // together so the dropdown selection can never disagree with the query.
  const status = filter === "failed" ? "all" : filter;
  const deliveryFilter = filter === "failed" ? "failed" : "all";
  const [selectedIds, setSelectedIds] = useState([]);
  const [retrying, setRetrying] = useState(false);
  const [bulkConfirm, setBulkConfirm] = useState(null);
  const [bulkPending, setBulkPending] = useState(false);
  const [deleteTyped, setDeleteTyped] = useState("");
  const [sort, setSort] = useState("joined_desc");
  const [selectAll, setSelectAll] = useState(false);
  const [selectTruncated, setSelectTruncated] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [cursors, setCursors] = useState([null]);
  const [pageIndex, setPageIndex] = useState(0);
  const queryClient = useQueryClient();
  const isJoinedSort = sort === "joined_asc" || sort === "joined_desc";
  const cursor = isJoinedSort ? (cursors[pageIndex] ?? null) : null;
  const [extra, setExtra] = useState(initialQuestion ? { question: initialQuestion } : {});
  const extraQuery = new URLSearchParams(extra).toString();
  const criteria = `${status}\u0000${search}\u0000${sort}\u0000${deliveryFilter}\u0000${extraQuery}`;
  const { data, error, isFetching, isPending, refetch } = useQuery({
    queryKey: [
      ...dashboardQueryKeys.subscriberPage(
        waitlist.id,
        status,
        deliveryFilter,
        search,
        sort,
        pageIndex,
        cursor,
      ),
      extraQuery,
    ],
    staleTime: 15_000,
    retry: false,
    queryFn: async ({ signal }) => {
      const params = new URLSearchParams({ status, sort, delivery: deliveryFilter });
      for (const [key, value] of Object.entries(extra)) if (value) params.set(key, value);
      if (search) params.set("q", search);
      params.set("page", String(pageIndex));
      if (cursor) params.set("cursor", cursor);
      const response = await fetch(
        `/api/wait-lists/${encodeURIComponent(waitlist.id)}/subscribers?${params}`,
        { signal, cache: "no-store" },
      );
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Unable to load signups.");
      return payload;
    },
  });
  const result = data ?? EMPTY_RESULT;
  const loadedCriteria = data ? criteria : null;
  const loading = isFetching || (isPending && !error);
  const [sheet, setSheet] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [selectedExportColumns, setExportColumns] = useState(null);
  const [visibleCustomIds, setVisibleCustomIds] = useState(() =>
    waitlist.kind === "FORM" && Array.isArray(waitlist.formFieldDefs)
      ? waitlist.formFieldDefs.slice(0, 2).map((def) => def.id)
      : [],
  );
  const importFile = useRef(null);
  const [fileName, setFileName] = useState("");
  const [importing, setImporting] = useState(false);
  const [importPlanError, setImportPlanError] = useState("");
  const [copiedId, setCopiedId] = useState(null);
  const [origin, setOrigin] = useState("");
  const searchInputRef = useRef(null);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const flags = result.flags || {
    projectKind: waitlist.kind,
    formFieldDefs: waitlist.formFieldDefs,
    showReferrals: waitlist.showReferrals,
    sendEmailsToSubscribers: waitlist.sendEmailsToSubscribers,
    publicSlug: waitlist.publicSlug,
  };
  const isForm = (flags.projectKind || waitlist.kind) === "FORM";
  const formFieldDefs = useMemo(
    () =>
      Array.isArray(flags.formFieldDefs)
        ? flags.formFieldDefs
        : Array.isArray(waitlist.formFieldDefs)
          ? waitlist.formFieldDefs
          : [],
    [flags.formFieldDefs, waitlist.formFieldDefs],
  );
  const allExportColumns = useMemo(
    () => [
      ...projectColumns(waitlist.kind),
      ...formFieldDefs.map((def) => ({
        key: `cf:${def.id}`,
        label: `Question: ${def.label}`,
      })),
    ],
    [formFieldDefs, waitlist.kind],
  );
  const exportColumns = selectedExportColumns ?? allExportColumns.map((column) => column.key);
  const activeCustomFieldDefs = useMemo(
    () => visibleCustomIds.map((id) => formFieldDefs.find((f) => f.id === id)).filter(Boolean),
    [formFieldDefs, visibleCustomIds],
  );

  useEffect(() => {
    const timeout = setTimeout(() => {
      setSearch(query.trim());
      setCursors([null]);
      setPageIndex(0);
      setSelectedIds([]);
      setSelectAll(false);
      setSelectTruncated(false);
    }, 250);
    return () => clearTimeout(timeout);
  }, [query]);

  function resetList() {
    setCursors([null]);
    setPageIndex(0);
    setSelectedIds([]);
    setSelectAll(false);
    setSelectTruncated(false);
  }

  function changeFilter(value) {
    setFilter(value);
    resetList();
  }

  function toggleSort() {
    setSort((current) => (current === "joined_asc" ? "joined_desc" : "joined_asc"));
    resetList();
  }

  function toggleColumnSort(column) {
    setSort((current) => {
      const [field, dir] = current.split("_");
      if (field === column) return `${column}_${dir === "asc" ? "desc" : "asc"}`;
      if (column === "email") return "email_asc";
      if (column === "points") return "points_desc";
      if (column === "status") return "status_desc";
      return "position_asc";
    });
    resetList();
  }

  function invalidateDashboardData() {
    void queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.subscribers(waitlist.id) });
    void queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.analytics(waitlist.id) });
  }

  async function exportCsv(layout = "wide") {
    setExporting(true);
    try {
      const params = new URLSearchParams({
        ...(["groups", "answers"].includes(layout) ? { rows: layout } : {}),
        status,
        sort,
        delivery: deliveryFilter,
        columns: exportColumns.join(","),
      });
      for (const [key, value] of Object.entries(extra)) if (value) params.set(key, value);
      if (search) params.set("q", search);
      const response = await fetch(
        `/api/wait-lists/${encodeURIComponent(waitlist.id)}/subscribers?${params}`,
        { method: "POST" },
      );
      if (!response.ok) {
        const error = await response.json().catch(() => null);
        throw new Error(error?.error || "Unable to export responses.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = ["groups", "answers"].includes(layout)
        ? `${waitlist.name || "form"}-${layout}.csv`
        : `${waitlist.name || "project"}-${isForm ? "responses" : "signups"}.csv`;
      anchor.click();
      URL.revokeObjectURL(url);
      setSheet(null);
    } catch (error) {
      toast.error(error.message || "The export could not be created. Try again.");
    } finally {
      setExporting(false);
    }
  }

  async function runImport(event) {
    event.preventDefault();
    setImportPlanError("");
    const file = new FormData(event.currentTarget).get("file");
    setImporting(true);
    try {
      const data = new FormData();
      data.set("file", file);
      const outcome = await importSignups(waitlist.id, data);
      if (outcome.ok) {
        const parts = [
          `${outcome.imported.toLocaleString()} signup${outcome.imported === 1 ? "" : "s"} imported`,
        ];
        if (outcome.duplicates > 0)
          parts.push(`${outcome.duplicates.toLocaleString()} already on the list`);
        if (outcome.invalid > 0)
          parts.push(`${outcome.invalid.toLocaleString()} failed validation`);
        if (outcome.referralsLinked > 0)
          parts.push(
            `${outcome.referralsLinked.toLocaleString()} referral${outcome.referralsLinked === 1 ? "" : "s"} linked`,
          );
        toast.success(`${parts.join(", ")}.`);
        invalidateDashboardData();
      } else if (outcome.code === "PLAN_UPGRADE_REQUIRED") {
        setImportPlanError(outcome.message);
      } else toast.error(outcome.message);
    } catch {
      toast.error("Couldn't import that file. Try again.");
    } finally {
      setImporting(false);
    }
  }

  async function copyText(text, id) {
    setCopiedId(null);
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard access is unavailable.");
      await navigator.clipboard.writeText(text);
      setCopiedId(id ?? null);
    } catch {
      toast.error("Copy didn't work. Select the text manually.");
    }
  }

  async function retryEmails(ids) {
    setRetrying(true);
    try {
      const result = await retryFailedVerification({ waitListId: waitlist.id, signupIds: ids });
      if (!result.ok) throw new Error(result.message);
      toast.success(result.message);
      if (!selectAll) setSelectedIds([]);
      invalidateDashboardData();
    } catch (error) {
      toast.error(error.message || "Could not retry confirmation emails.");
    } finally {
      setRetrying(false);
    }
  }

  async function runBulkBatch(action, ids) {
    const response = await fetch(
      `/api/wait-lists/${encodeURIComponent(waitlist.id)}/subscribers/batch`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ids }),
      },
    );
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || "Unable to update signups.");
    return payload;
  }

  function refreshAfterBulk() {
    setSelectedIds([]);
    setSelectAll(false);
    setSelectTruncated(false);
    invalidateDashboardData();
  }

  async function undoBulkOffboard(ids) {
    try {
      const payload = await runBulkBatch("resubscribe", ids);
      const skipped = payload.alreadyInState || 0;
      toast.success(
        `Marketing updates restored for ${payload.processed.toLocaleString()} signup${payload.processed === 1 ? "" : "s"}.` +
          (skipped > 0 ? ` ${skipped} already subscribed - skipped.` : ""),
      );
      refreshAfterBulk();
    } catch (error) {
      toast.error(error.message || "Could not undo the offboard.");
    }
  }

  async function runBulk(action) {
    const ids = selectedIds;
    setBulkPending(true);
    try {
      const payload = await runBulkBatch(action, ids);
      if (action === "delete") {
        toast.success(
          `Deleted ${payload.deleted.toLocaleString()} signup${payload.deleted === 1 ? "" : "s"}. ` +
            `${payload.referralsSevered.toLocaleString()} referral edge${payload.referralsSevered === 1 ? " was" : "s were"} severed.`,
        );
        setBulkConfirm(null);
        setDeleteTyped("");
      } else {
        const fresh = payload.offboardedIds || [];
        if (!fresh.length) {
          toast.success("Everyone selected was already offboarded.");
        } else {
          const queued = payload.emailsQueued || 0;
          const duplicates = payload.duplicateSkipped || 0;
          const skipped = payload.alreadyInState || 0;
          const skippedNote = skipped > 0 ? ` ${skipped} already offboarded - skipped.` : "";
          let emailNote;
          if (queued > 0) {
            emailNote =
              ` ${queued.toLocaleString()} goodbye email${queued === 1 ? " is" : "s are"} on the way.` +
              (duplicates > 0
                ? ` ${duplicates} skipped as duplicate${duplicates === 1 ? "" : "s"}.`
                : "");
          } else if (duplicates > 0) {
            emailNote = " No new goodbye emails - already sent or cancelled for this selection.";
          } else if (payload.emailTemplateMissing) {
            emailNote = " No offboarding template exists, so no goodbye emails were sent.";
          } else if (payload.deliveryConfigured === false) {
            emailNote = " Email delivery is not configured, so no goodbye emails were sent.";
          } else {
            emailNote = " No goodbye emails were queued.";
          }
          toast.success(
            `Offboarded ${fresh.length.toLocaleString()} signup${fresh.length === 1 ? "" : "s"}.${skippedNote}${emailNote}`,
            {
              action: { label: "Undo", onClick: () => undoBulkOffboard(fresh) },
              duration: 30_000,
            },
          );
        }
        setBulkConfirm(null);
      }
      refreshAfterBulk();
    } catch (error) {
      toast.error(error.message || "Could not update the selected signups.");
    } finally {
      setBulkPending(false);
    }
  }

  async function selectAllMatching() {
    setSelecting(true);
    try {
      const params = new URLSearchParams({ status, sort, delivery: deliveryFilter });
      for (const [key, value] of Object.entries(extra)) if (value) params.set(key, value);
      if (search) params.set("q", search);
      params.set("select", "ids");
      const response = await fetch(
        `/api/wait-lists/${encodeURIComponent(waitlist.id)}/subscribers?${params}`,
        { cache: "no-store" },
      );
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Unable to select signups.");
      setSelectedIds(payload.ids);
      setSelectAll(true);
      setSelectTruncated(Boolean(payload.truncated));
    } catch {
      toast.error("Could not select every signup. Try again.");
    } finally {
      setSelecting(false);
    }
  }

  function deliveryLabel(row) {
    const email = row.verificationDelivery;
    if (!email) return row.verifiedAt ? "No confirmation record" : "No confirmation email recorded";
    if (email.status === "DELIVERED") return "Accepted by sender";
    if (email.status === "PENDING" || email.status === "PROCESSING") return "Sending";
    if (email.issue === "RECIPIENT_SUPPRESSED") return "Not sent · suppressed";
    if (email.issue === "SIGNUP_NOT_SENDABLE") return "Failed · needs a fresh link";
    return "Failed";
  }

  const retryableVerification = useCallback(
    (row) => {
      const email = row.verificationDelivery;
      return Boolean(
        email?.status === "FAILED" &&
        email.issue !== "RECIPIENT_SUPPRESSED" &&
        (email.issue !== "SIGNUP_NOT_SENDABLE" || deliveryFilter === "failed"),
      );
    },
    [deliveryFilter],
  );

  const retryableSelectedIds = useMemo(
    () =>
      result.data
        .filter((row) => selectedIds.includes(row.id) && retryableVerification(row))
        .map((row) => row.id),
    [result.data, selectedIds, retryableVerification],
  );

  const showingStart = result.total === 0 ? 0 : pageIndex * PAGE_SIZE + 1;
  const showingEnd = Math.min((pageIndex + 1) * PAGE_SIZE, result.total);
  const profile =
    sheet?.type === "profile"
      ? result.data.find((row) => row.id === sheet.row.id) || sheet.row
      : null;
  const profileStatus = useMemo(
    () => (profile?.verifiedAt ? "Verified" : "Needs confirmation"),
    [profile],
  );
  const profileLink =
    !isForm && origin && profile?.referralCode && flags.publicSlug && flags.showReferrals
      ? `${origin}/w/${flags.publicSlug}?r=${profile.referralCode}`
      : null;
  const requestedSearch = query.trim();
  const criteriaChanging = requestedSearch !== search || loadedCriteria !== criteria;
  const isUpdating = loading || (criteriaChanging && !error);
  const loadedFilters = loadedCriteria?.split("\u0000") || [];
  const appliedCriteriaLabel = loadedCriteria
    ? `${loadedFilters[1] ? `“${loadedFilters[1]}” · ` : ""}${
        loadedFilters[3] === "failed"
          ? "Email failed"
          : FILTER_OPTIONS.find((option) => option.value === loadedFilters[0])?.label ||
            "All signups"
      }`
    : "the initial signup list";
  const emptyTitle =
    deliveryFilter === "failed"
      ? "No failed confirmation emails"
      : search || Object.values(extra).some(Boolean)
        ? `No ${isForm ? "responses" : "signups"} match these filters`
        : status === "verified"
          ? "No verified entries yet"
          : status === "pending"
            ? "No entries need confirmation"
            : status === "partial"
              ? "No partial drafts yet"
              : status === "qualified"
                ? "No qualified responses yet"
                : status === "disqualified"
                  ? "No disqualified responses"
                  : `No ${isForm ? "responses" : "signups"} yet`;
  const emptyDescription =
    search || Object.values(extra).some(Boolean) || status !== "all" || deliveryFilter !== "all"
      ? "Try a different search or filter."
      : `Publish and share your ${isForm ? "form" : "waitlist page"} to collect the first responses.`;

  const columnHelper = useMemo(() => createColumnHelper(), []);
  const columns = useMemo(
    () => [
      columnHelper.display({
        id: "selection",
        header: () => (
          <Checkbox
            aria-label="Select all rows on this page"
            checked={
              result.data.length > 0 && result.data.every((row) => selectedIds.includes(row.id))
            }
            onCheckedChange={(checked) => {
              setSelectedIds(checked ? result.data.map((row) => row.id) : []);
              setSelectAll(false);
              setSelectTruncated(false);
            }}
          />
        ),
        meta: { className: "w-10 px-3" },
        cell: ({ row }) => (
          <Checkbox
            aria-label={`Select ${row.original.email}`}
            checked={selectedIds.includes(row.original.id)}
            onClick={(event) => event.stopPropagation()}
            onCheckedChange={(checked) => {
              setSelectedIds((items) =>
                checked
                  ? [...items, row.original.id]
                  : items.filter((id) => id !== row.original.id),
              );
              setSelectAll(false);
              setSelectTruncated(false);
            }}
          />
        ),
      }),
      columnHelper.accessor("email", {
        header: isForm ? "Respondent" : "Email",
        meta: { className: "w-21/50 px-4 py-3 sm:w-auto" },
        cell: ({ row }) => {
          const email = row.original.email;
          const displayLabel = email || "Anonymous respondent";
          return (
            <span className="group inline-flex max-w-full flex-wrap items-center gap-1">
              <Button
                type="button"
                className="min-w-0 px-1 font-medium break-all underline-offset-4 focus-visible:underline sm:break-normal"
                variant="ghost"
                onClick={() => {
                  setCopiedId(null);
                  setSheet({ type: "profile", row: row.original });
                }}
              >
                {displayLabel}
              </Button>
              {row.original.reviewState && (
                <span className="text-caption text-product-text-secondary">
                  {row.original.reviewState}
                </span>
              )}
              {isForm && (
                <span className="order-last grid w-full gap-1 px-1 text-xs text-product-text-secondary sm:hidden">
                  {activeCustomFieldDefs.slice(0, 2).map((field) => {
                    const answer = Array.isArray(row.original.customFields)
                      ? row.original.customFields.find((entry) => entry.id === field.id)
                      : null;
                    return (
                      <span className="truncate" key={field.id}>
                        {answer?.label || field.label} · {formatCellPreview(answer?.value)}
                      </span>
                    );
                  })}
                </span>
              )}
              {email ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="shrink-0 opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                  aria-label={`Copy ${email}`}
                  onClick={(event) => {
                    event.stopPropagation();
                    copyText(email, row.original.id);
                  }}
                >
                  <HugeiconsIcon
                    icon={copiedId === row.original.id ? Tick01Icon : CopyIcon}
                    aria-hidden="true"
                  />
                </Button>
              ) : null}
            </span>
          );
        },
      }),
      ...(waitlist.collectPhone
        ? [
            columnHelper.accessor("phone", {
              header: "Phone",
              meta: { className: "hidden min-w-40 px-4 py-3 sm:table-cell" },
              cell: ({ row, getValue }) => {
                const phone = getValue();
                if (!phone) return <span className="text-product-text-secondary">-</span>;
                const copyId = `${row.original.id}:phone`;
                const copied = copiedId === copyId;
                return (
                  <span className="inline-flex max-w-full items-center gap-1">
                    <span className="max-w-40 truncate font-medium tabular-nums" title={phone}>
                      {phone}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="shrink-0"
                      aria-label={
                        copied
                          ? `Phone number copied for ${row.original.email}`
                          : `Copy phone number for ${row.original.email}`
                      }
                      onClick={(event) => {
                        event.stopPropagation();
                        copyText(phone, copyId);
                      }}
                    >
                      <HugeiconsIcon icon={copied ? Tick01Icon : CopyIcon} aria-hidden="true" />
                    </Button>
                    <span className="sr-only" aria-live="polite" aria-atomic="true">
                      {copied ? `Phone number for ${row.original.email} copied to clipboard.` : ""}
                    </span>
                  </span>
                );
              },
            }),
          ]
        : []),
      columnHelper.accessor("country", {
        header: "Country",
        meta: { className: "hidden px-4 py-3 sm:table-cell" },
        cell: ({ row }) => (
          <span className="text-product-text-secondary">
            {locationLabel(row.original.city, row.original.country)}
          </span>
        ),
      }),
      columnHelper.accessor("utmSource", {
        header: "Source",
        meta: { className: "hidden px-4 py-3 lg:table-cell" },
        cell: ({ row }) => (
          <span
            className="block max-w-32 truncate text-product-text-secondary"
            title={
              [row.original.utmSource, row.original.utmMedium, row.original.utmCampaign]
                .filter(Boolean)
                .join(" · ") || undefined
            }
          >
            {row.original.utmSource || "Direct"}
          </span>
        ),
      }),
      columnHelper.accessor("deviceType", {
        header: "Device",
        meta: { className: "hidden px-4 py-3 lg:table-cell" },
        cell: ({ row }) => (
          <span
            className="block max-w-32 truncate text-product-text-secondary"
            title={row.original.device || undefined}
          >
            {deviceLabel(row.original.deviceType, row.original.device) === "Not available"
              ? "-"
              : deviceLabel(row.original.deviceType, row.original.device)}
          </span>
        ),
      }),
      ...(!isForm && flags.showReferrals
        ? [
            columnHelper.accessor("position", {
              header: () => (
                <SortHeaderButton
                  label="Position"
                  active={sort === "position_asc" || sort === "position_desc"}
                  direction={sort === "position_desc" ? "desc" : "asc"}
                  actionLabel={
                    sort === "position_asc"
                      ? "Sort by lowest position first"
                      : "Sort by leaderboard first"
                  }
                  onToggle={() => toggleColumnSort("position")}
                />
              ),
              meta: { className: "hidden px-4 py-3 sm:table-cell" },
              cell: ({ getValue }) => (
                <span className="text-product-text-secondary">
                  {getValue() == null ? "-" : `#${getValue()}`}
                </span>
              ),
            }),
          ]
        : []),
      ...(!isForm
        ? [
            columnHelper.accessor("points", {
              header: () => (
                <span className="inline-flex items-center gap-1">
                  <SortHeaderButton
                    label="Points"
                    active={sort === "points_desc" || sort === "points_asc"}
                    direction={sort === "points_asc" ? "asc" : "desc"}
                    actionLabel={
                      sort === "points_desc"
                        ? "Sort by fewest points first"
                        : "Sort by most points first"
                    }
                    onToggle={() => toggleColumnSort("points")}
                  />
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <Button
                            type="button"
                            className="cursor-help rounded-full text-product-text-secondary"
                            aria-label="How points work"
                            size="icon-touch"
                            variant="product-option"
                          />
                        }
                      >
                        <HugeiconsIcon icon={CircleQuestionMarkIcon} size={14} aria-hidden="true" />
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="max-w-64">
                        Verifying an email earns 50 points. When someone they referred verifies, the
                        referrer earns 30 points. Referrals only count while marked clear or
                        approved, and signups from one IP over the velocity limit earn nothing.
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </span>
              ),
              meta: { className: "hidden px-4 py-3 text-right tabular-nums sm:table-cell" },
              cell: ({ getValue }) => (
                <span className="text-product-text-secondary tabular-nums">
                  {(getValue() ?? 0).toLocaleString()}
                </span>
              ),
            }),
          ]
        : []),
      ...activeCustomFieldDefs.map((fieldDef) =>
        columnHelper.display({
          id: `cf:${fieldDef.id}`,
          header: () => (
            <span className="block max-w-44 truncate" title={fieldDef.label}>
              {fieldDef.label}
            </span>
          ),
          meta: { className: "hidden max-w-48 px-4 py-3 md:table-cell" },
          cell: ({ row }) => {
            const list = Array.isArray(row.original.customFields) ? row.original.customFields : [];
            const match = list.find((item) => item?.id === fieldDef.id);
            const value = formatCellPreview(match?.value);
            const text =
              match?.label && match.label !== fieldDef.label ? `${match.label}: ${value}` : value;
            return (
              <span
                className="block max-w-44 truncate text-sm text-product-text-primary"
                title={text}
              >
                {text}
              </span>
            );
          },
        }),
      ),
      ...(isForm
        ? [
            columnHelper.accessor("submissionStatus", {
              header: "State",
              meta: { className: "hidden px-4 py-3 lg:table-cell" },
              cell: ({ row }) => {
                const subStatus = row.original.submissionStatus || "COMPLETED";
                const variant = subStatus === "DISQUALIFIED" ? "destructive" : "outline";
                return (
                  <Badge variant={variant}>
                    {subStatus.charAt(0) + subStatus.slice(1).toLowerCase()}
                  </Badge>
                );
              },
            }),
          ]
        : []),
      columnHelper.accessor("createdAt", {
        header: () => (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="-ml-2 gap-1 px-2 font-medium text-product-text-secondary"
            onClick={toggleSort}
            aria-label={sort === "joined_asc" ? "Sort by newest first" : "Sort by oldest first"}
          >
            {isForm ? "Submitted" : "Joined"}{" "}
            <span aria-hidden="true">{sort === "joined_asc" ? "↑" : "↓"}</span>
          </Button>
        ),
        meta: { className: "hidden px-4 py-3 sm:table-cell" },
        cell: ({ getValue }) => (
          <span className="text-product-text-secondary" title={formatDate(getValue())}>
            {timeAgo(getValue())}
          </span>
        ),
      }),
      ...(flags.sendEmailsToSubscribers
        ? [
            columnHelper.accessor("verifiedAt", {
              header: () => (
                <SortHeaderButton
                  label="Status"
                  active={sort === "status_desc" || sort === "status_asc"}
                  direction={sort === "status_asc" ? "asc" : "desc"}
                  actionLabel={
                    sort === "status_desc" ? "Show needs confirmation first" : "Show verified first"
                  }
                  onToggle={() => toggleColumnSort("status")}
                />
              ),
              meta: { className: "w-29/50 px-4 py-3 text-right sm:w-auto sm:text-left" },
              cell: ({ getValue }) => {
                const verified = Boolean(getValue());
                return (
                  <span className={cn("product-status", verified ? "product-status-success" : "")}>
                    <span aria-hidden="true">{verified ? "●" : "○"}</span>
                    {verified ? "Verified" : "Needs confirmation"}
                  </span>
                );
              },
            }),
          ]
        : []),
      columnHelper.display({
        id: "emailDelivery",
        header: "Confirmation",
        meta: { className: "px-4 py-3" },
        cell: ({ row }) => {
          const label = deliveryLabel(row.original);
          const failed = label === "Failed";
          return (
            <span
              className={cn(
                "inline-flex items-center gap-1.5 text-xs",
                failed ? "text-product-danger-text" : "text-product-text-secondary",
              )}
              title={`Confirmation email: ${label}`}
            >
              <HugeiconsIcon icon={Mail01Icon} size={15} aria-hidden="true" />
              <span className="sr-only">Confirmation email: </span>
              {label}
            </span>
          );
        },
      }),
    ],
    [
      columnHelper,
      isForm,
      activeCustomFieldDefs,
      flags.showReferrals,
      flags.sendEmailsToSubscribers,
      waitlist.collectPhone,
      sort,
      copiedId,
      result.data,
      selectedIds,
    ],
  );
  const table = useReactTable({
    data: result.data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount: -1,
    state: { pagination: { pageIndex, pageSize: PAGE_SIZE } },
  });
  const rows = table.getRowModel().rows;

  return (
    <section className="product-ui" aria-labelledby="audience-title">
      <header className="mb-7 flex items-center justify-between gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="grid gap-2">
            <h2 id="audience-title" className="text-2xl!">
              {isForm ? "Responses" : "Signups"}
            </h2>
          </div>
          {view === "subscribers" && (
            <div className="flex flex-wrap gap-2">
              {!isForm && canManage && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setFileName("");
                    setSheet({ type: "import" });
                  }}
                >
                  <HugeiconsIcon icon={Upload01Icon} aria-hidden="true" /> Import
                </Button>
              )}
              <Button
                variant="outline"
                onClick={() => setSheet({ type: "export" })}
                disabled={isUpdating}
              >
                <HugeiconsIcon icon={Download01Icon} aria-hidden="true" /> Export
              </Button>
            </div>
          )}
        </div>
        {!isForm && (
          <div
            className="mt-6 flex flex-wrap gap-2 [&_button[aria-pressed=true]]:bg-product-bg-inset [&_button[aria-pressed=true]]:text-product-text-primary"
            role="group"
            aria-label={isForm ? "Response views" : "Signup views"}
          >
            <Button
              variant="ghost"
              aria-pressed={view === "subscribers"}
              onClick={() => setView("subscribers")}
            >
              {isForm ? "Responses" : "Signups"}
            </Button>
            <Button
              variant="ghost"
              aria-pressed={view === "referrals"}
              onClick={() => setView("referrals")}
            >
              Referral review
              {initialReviews.filter((review) => review.reviewStatus === "NEEDS_REVIEW").length >
                0 &&
                ` · ${initialReviews.filter((review) => review.reviewStatus === "NEEDS_REVIEW").length}`}
            </Button>
          </div>
        )}{" "}
      </header>

      {flags.hiddenSignups > 0 && (
        <div
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-product-bg-inset px-4 py-3"
          role="status"
        >
          <p className="m-0 text-sm text-product-text-primary">
            <strong>
              {flags.hiddenSignups.toLocaleString()} more{" "}
              {flags.hiddenSignups === 1 ? "response is" : "responses are"} saved.
            </strong>{" "}
            Free shows and exports up to 500 responses per month (all extra responses are still
            collected and saved). Upgrade to Pro to unlock your full history.
          </p>
          <UpgradeButton
            label={canManageBilling ? "View Pro plans" : "See Pro plans"}
            feature="Unlimited responses"
            canManageBilling={canManageBilling}
            workspaceId={waitlist.workspaceId}
          />
        </div>
      )}

      {view === "referrals" ? (
        <ReferralReview
          waitListId={waitlist.id}
          initialReviews={initialReviews}
          initialLoadError={initialReviewsFailed}
          canManage={canManage}
        />
      ) : (
        <>
          <div className="min-w-0" aria-busy={isUpdating}>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 max-[640px]:items-stretch">
              <search className="w-full sm:max-w-sm">
                <Label className="sr-only" htmlFor="audience-search">
                  {isForm ? "Search by email or response ID" : "Search signups by email"}
                </Label>
                <InputGroup className="h-10">
                  <InputGroupAddon>
                    <HugeiconsIcon icon={Search01Icon} size={16} aria-hidden="true" />
                  </InputGroupAddon>
                  <InputGroupInput
                    ref={searchInputRef}
                    id="audience-search"
                    type="search"
                    autoComplete="off"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search by email"
                    maxLength={120}
                  />
                  {query && (
                    <InputGroupAddon align="inline-end">
                      <InputGroupButton
                        size="icon-xs"
                        aria-label="Clear search"
                        onClick={() => {
                          setQuery("");
                          searchInputRef.current?.focus();
                        }}
                      >
                        <HugeiconsIcon icon={Cancel01Icon} size={15} aria-hidden="true" />
                      </InputGroupButton>
                    </InputGroupAddon>
                  )}
                </InputGroup>
              </search>
              <div className="flex flex-wrap items-center gap-2 max-[640px]:w-full">
                {isForm && (
                  <ResponseViews
                    reviewsEnabled={canManage && flags.reviewsEnabled}
                    id={waitlist.id}
                    fields={formFieldDefs}
                    config={{ query, filter, columns: visibleCustomIds, extra }}
                    onApply={(next) => {
                      setQuery(next.query);
                      setSearch(next.query.trim());
                      setFilter(next.filter);
                      setExtra(next.extra);
                      setVisibleCustomIds(next.columns);
                      resetList();
                    }}
                  />
                )}
                {formFieldDefs.length > 0 && (
                  <Popover>
                    <PopoverTrigger
                      render={
                        <Button variant="outline" size="default" type="button">
                          Columns ({activeCustomFieldDefs.length})
                        </Button>
                      }
                    />
                    <PopoverContent align="end" className="w-64 p-3">
                      <p className="mt-0 mb-2 text-xs font-semibold text-product-text-secondary">
                        Question columns (max 4)
                      </p>
                      <div className="grid max-h-60 gap-1.5 overflow-y-auto">
                        {formFieldDefs.map((def) => {
                          const checked = visibleCustomIds.includes(def.id);
                          const disabled = !checked && visibleCustomIds.length >= 4;
                          return (
                            <Label key={def.id} className="flex items-center gap-2 text-xs">
                              <Checkbox
                                checked={checked}
                                disabled={disabled}
                                onCheckedChange={(val) =>
                                  setVisibleCustomIds((prev) =>
                                    val
                                      ? [...prev.slice(0, 3), def.id]
                                      : prev.filter((item) => item !== def.id),
                                  )
                                }
                              />
                              <span className="truncate">{def.label}</span>
                            </Label>
                          );
                        })}
                      </div>
                    </PopoverContent>
                  </Popover>
                )}
                <Select value={filter} onValueChange={changeFilter}>
                  <SelectTrigger className="w-52 max-[640px]:w-full" aria-label="Filter responses">
                    <SelectValue>
                      {FILTER_OPTIONS.find((option) => option.value === filter)?.label ?? filter}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {FILTER_OPTIONS.filter(
                      (o) =>
                        isForm ||
                        !["completed", "partial", "qualified", "disqualified"].includes(o.value),
                    ).map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {selectedIds.length > 0 && (
              <div
                className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm"
                role="group"
                aria-label="Selected rows"
              >
                <span>
                  {selectAll
                    ? `All ${selectedIds.length.toLocaleString()} ${isForm ? "responses" : "signups"} selected`
                    : `${selectedIds.length} selected on this page`}
                  {selectTruncated ? " (first 2,000)" : ""}
                </span>
                {!selectAll &&
                  selectedIds.length === result.data.length &&
                  result.total > result.data.length && (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={selecting || !canManage}
                      onClick={selectAllMatching}
                    >
                      {selecting
                        ? "Selecting…"
                        : `Select all ${result.total.toLocaleString()} ${isForm ? "responses" : "signups"}`}
                    </Button>
                  )}
                <Button
                  variant="outline"
                  disabled={
                    !canManage ||
                    retrying ||
                    selectAll ||
                    retryableSelectedIds.length === 0 ||
                    retryableSelectedIds.length > 25
                  }
                  onClick={() => retryEmails(retryableSelectedIds)}
                >
                  {retrying ? "Retrying…" : "Retry failed confirmations"}
                </Button>
                {selectAll && retryableSelectedIds.length > 0 && (
                  <span className="text-product-text-secondary">
                    Retry failed confirmations applies to the current page.
                  </span>
                )}
                {retryableSelectedIds.length > 25 && (
                  <span className="text-product-text-secondary">
                    Select up to 25 failed confirmations at a time to retry.
                  </span>
                )}
                {canManage && (
                  <>
                    {!isForm && (
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <Button
                                variant="outline"
                                disabled={bulkPending || selectedIds.length > 1000}
                                onClick={() => setBulkConfirm("offboard")}
                              />
                            }
                          >
                            Offboard
                          </TooltipTrigger>
                          <TooltipContent side="bottom" className="max-w-64">
                            Stops marketing and broadcast emails while keeping their signup row,
                            position, points, and referral history intact.
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    )}
                    <Button
                      variant="outline-destructive"
                      disabled={bulkPending || selectedIds.length > 1000}
                      onClick={() => {
                        setDeleteTyped("");
                        setBulkConfirm("delete");
                      }}
                    >
                      Delete
                    </Button>
                  </>
                )}
                {selectedIds.length > 1000 && (
                  <span className="text-product-text-secondary">
                    Bulk actions handle up to 1,000 at a time - narrow the search or filter first.
                  </span>
                )}
              </div>
            )}

            {error && (
              <div
                className="product-field-error flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                role="alert"
              >
                <span>
                  {result.data.length
                    ? `Couldn’t refresh the list. Showing the last loaded results for ${appliedCriteriaLabel}.`
                    : "Signups couldn’t be loaded."}
                </span>
                <Button variant="outline" onClick={() => void refetch()}>
                  Try again
                </Button>
              </div>
            )}
            <div className="overflow-x-auto [&_td]:px-3 [&_td]:py-4.5 [&_td:first-child]:pl-0 [&_td:last-child]:pr-0 [&_th]:border-b [&_th]:px-3 [&_th]:text-caption [&_th:first-child]:pl-0 [&_th:last-child]:pr-0">
              <Table
                className="w-full min-w-192 table-fixed border-collapse text-left sm:table-auto"
                scrollLabel="Signups"
              >
                <TableHeader className="text-product-text-secondary">
                  {table.getHeaderGroups().map((headerGroup) => (
                    <TableRow key={headerGroup.id}>
                      {headerGroup.headers.map((header) => (
                        <TableHead
                          key={header.id}
                          scope="col"
                          className={cn(
                            "font-medium",
                            header.column.columnDef.meta?.className || "",
                          )}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                        </TableHead>
                      ))}
                    </TableRow>
                  ))}
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow
                      key={row.original.id}
                      className="cursor-pointer hover:bg-transparent [&_button]:min-h-10 [&_button]:text-left [&_button]:focus-visible:outline-2 [&_button]:focus-visible:outline-offset-2 [&_button]:focus-visible:outline-product-focus"
                      onClick={() => {
                        setCopiedId(null);
                        setSheet({ type: "profile", row: row.original });
                      }}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell
                          key={cell.id}
                          className={cell.column.columnDef.meta?.className || ""}
                        >
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                  {!loading && !criteriaChanging && !error && rows.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={columns.length} className="px-4 py-16 text-center">
                        <HugeiconsIcon
                          icon={UserGroupIcon}
                          className="mx-auto mb-3 text-product-text-secondary"
                          aria-hidden="true"
                        />
                        <p className="font-medium">{emptyTitle}</p>
                        <p className="mt-1 text-product-text-secondary">{emptyDescription}</p>
                        {search || status !== "all" ? (
                          <Button
                            className="mt-4"
                            variant="outline"
                            onClick={() => {
                              setQuery("");
                              setFilter("all");
                            }}
                          >
                            Clear filters
                          </Button>
                        ) : (
                          <Link
                            prefetch={false}
                            className={`${buttonVariants({ variant: "outline" })} mt-4`}
                            href={`/projects/${encodeURIComponent(waitlist.id)}`}
                          >
                            Open page builder
                          </Link>
                        )}
                      </TableCell>
                    </TableRow>
                  )}
                  {isUpdating && rows.length === 0 && (
                    <>
                      {[0, 1, 2, 3, 4].map((row) => (
                        <TableRow aria-hidden="true" key={row}>
                          {columns.map((column, colIdx) => (
                            <TableCell
                              className={cn("h-14", column.meta?.className || "")}
                              key={column.id || colIdx}
                            >
                              <i
                                className={
                                  colIdx === 0
                                    ? "block size-4 rounded bg-product-bg-inset motion-safe:animate-pulse"
                                    : colIdx === 1
                                      ? "block h-4 w-44 rounded bg-product-bg-inset motion-safe:animate-pulse"
                                      : colIdx === 2
                                        ? "block h-5.5 w-20 rounded-full bg-product-bg-inset motion-safe:animate-pulse"
                                        : "block h-3.5 w-14 rounded bg-product-bg-inset motion-safe:animate-pulse"
                                }
                              />
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </>
                  )}
                </TableBody>
              </Table>
            </div>
            <footer className="flex flex-wrap items-center justify-between gap-4 pt-6 text-caption text-product-text-secondary tabular-nums">
              <span aria-live="polite" aria-atomic="true">
                {showingStart}–{showingEnd} of {result.total}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  disabled={pageIndex === 0 || isUpdating}
                  onClick={() => {
                    setSelectedIds([]);
                    setSelectAll(false);
                    setSelectTruncated(false);
                    setPageIndex((current) => Math.max(0, current - 1));
                  }}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  disabled={!(isJoinedSort ? result.nextCursor : result.hasMore) || isUpdating}
                  onClick={() => {
                    setSelectedIds([]);
                    setSelectAll(false);
                    setSelectTruncated(false);
                    if (isJoinedSort) {
                      setCursors((current) => [
                        ...current.slice(0, pageIndex + 1),
                        result.nextCursor,
                      ]);
                    }
                    setPageIndex((current) => current + 1);
                  }}
                >
                  Next
                </Button>
              </div>
            </footer>
          </div>

          <Sheet
            open={sheet !== null}
            onOpenChange={(open) => {
              if (!open) {
                setSheet(null);
                setImportPlanError("");
              }
            }}
          >
            <SheetContent className="min-w-0 overflow-x-hidden overflow-y-auto data-[side=right]:max-sm:w-full">
              {sheet?.type === "profile" && profile && (
                <>
                  <SheetHeader>
                    <SheetTitle>{isForm ? "Response details" : "Signup details"}</SheetTitle>
                    <SheetDescription>
                      {isForm
                        ? "Everything recorded for this response."
                        : "Everything recorded for this signup."}
                    </SheetDescription>
                  </SheetHeader>
                  <div className="px-4 pb-4">
                    <dl className="grid gap-5 text-sm">
                      <div className="grid grid-cols-[104px_minmax(0,1fr)] gap-3">
                        <dt className="text-product-text-secondary">Email</dt>
                        <dd className="font-medium break-all">
                          {profile.email || "Anonymous respondent"}
                        </dd>
                      </div>
                      {profile.phone ? (
                        <div className="grid grid-cols-[104px_minmax(0,1fr)] gap-3">
                          <dt className="text-product-text-secondary">Phone</dt>
                          <dd className="font-medium break-all tabular-nums">{profile.phone}</dd>
                        </div>
                      ) : null}
                      {flags.sendEmailsToSubscribers && (
                        <div className="grid grid-cols-[104px_minmax(0,1fr)] gap-3">
                          <dt className="text-product-text-secondary">Status</dt>
                          <dd>{profileStatus}</dd>
                        </div>
                      )}
                      <div className="grid grid-cols-[104px_minmax(0,1fr)] gap-3">
                        <dt className="text-product-text-secondary">Confirmation email</dt>
                        <dd>
                          <p>{deliveryLabel(profile)}</p>
                          {profile.verificationDelivery?.issue && (
                            <p className="text-xs text-product-text-secondary">
                              Issue:{" "}
                              {profile.verificationDelivery.issue
                                .replaceAll("_", " ")
                                .toLowerCase()}
                            </p>
                          )}
                          {retryableVerification(profile) && canManage && (
                            <Button
                              className="mt-2"
                              variant="outline"
                              disabled={retrying}
                              onClick={() => retryEmails([profile.id])}
                            >
                              {retrying ? "Retrying…" : "Retry confirmation"}
                            </Button>
                          )}
                        </dd>
                      </div>
                      {!isForm && flags.showReferrals && (
                        <div className="grid grid-cols-[104px_minmax(0,1fr)] gap-3">
                          <dt className="text-product-text-secondary">Position</dt>
                          <dd className="tabular-nums">
                            {profile.position == null ? "-" : `#${profile.position}`}
                          </dd>
                        </div>
                      )}
                      <div className="grid grid-cols-[104px_minmax(0,1fr)] gap-3">
                        <dt className="text-product-text-secondary">Joined</dt>
                        <dd title={formatDate(profile.createdAt)}>{timeAgo(profile.createdAt)}</dd>
                      </div>
                      <div className="grid grid-cols-[104px_minmax(0,1fr)] gap-3">
                        <dt className="text-product-text-secondary">Location</dt>
                        <dd>
                          {locationLabel(profile.city, profile.country) === "-"
                            ? "Not available"
                            : locationLabel(profile.city, profile.country)}
                        </dd>
                      </div>
                      <div className="grid grid-cols-[104px_minmax(0,1fr)] gap-3">
                        <dt className="text-product-text-secondary">Device</dt>
                        <dd title={profile.device || undefined}>
                          {deviceLabel(profile.deviceType, profile.device)}
                        </dd>
                      </div>
                      {!isForm && flags.showReferrals && (
                        <div className="grid grid-cols-[104px_minmax(0,1fr)] gap-3">
                          <dt className="text-product-text-secondary">Referrals</dt>
                          <dd className="tabular-nums">{profile.referralCount ?? "-"}</dd>
                        </div>
                      )}
                      {!isForm && (
                        <div className="grid grid-cols-[104px_minmax(0,1fr)] gap-3">
                          <dt className="text-product-text-secondary">Points</dt>
                          <dd className="tabular-nums">{(profile.points ?? 0).toLocaleString()}</dd>
                        </div>
                      )}
                      <div className="grid grid-cols-[104px_minmax(0,1fr)] gap-3">
                        <dt className="text-product-text-secondary">Source</dt>
                        <dd>{profile.utmSource || "Direct"}</dd>
                      </div>
                      {(profile.utmMedium ||
                        profile.utmCampaign ||
                        profile.utmTerm ||
                        profile.utmContent) && (
                        <div className="grid grid-cols-[104px_minmax(0,1fr)] gap-3">
                          <dt className="text-product-text-secondary">Campaign</dt>
                          <dd className="min-w-0 break-words">
                            {[
                              profile.utmMedium && `medium: ${profile.utmMedium}`,
                              profile.utmCampaign && `campaign: ${profile.utmCampaign}`,
                              profile.utmTerm && `term: ${profile.utmTerm}`,
                              profile.utmContent && `content: ${profile.utmContent}`,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </dd>
                        </div>
                      )}
                      <div className="grid grid-cols-[104px_minmax(0,1fr)] gap-3">
                        <dt className="text-product-text-secondary">Landing</dt>
                        <dd className="min-w-0 break-all">
                          {profile.landingPage ? (
                            <span title={profile.landingPage}>{profile.landingPage}</span>
                          ) : (
                            "-"
                          )}
                        </dd>
                      </div>
                      <div className="grid grid-cols-[104px_minmax(0,1fr)] gap-3">
                        <dt className="text-product-text-secondary">Referrer</dt>
                        <dd className="min-w-0 break-all">
                          {profile.referrer ? (
                            <span title={profile.referrer}>{profile.referrer}</span>
                          ) : (
                            "-"
                          )}
                        </dd>
                      </div>
                      {profile.timezone && (
                        <div className="grid grid-cols-[104px_minmax(0,1fr)] gap-3">
                          <dt className="text-product-text-secondary">Timezone</dt>
                          <dd>{profile.timezone}</dd>
                        </div>
                      )}
                      {!isForm && flags.showReferrals && (
                        <div className="grid grid-cols-[104px_minmax(0,1fr)] gap-3">
                          <dt className="text-product-text-secondary">Referred by</dt>
                          <dd className="min-w-0">
                            {profile.referredBy?.email ? (
                              <Button
                                type="button"
                                title={profile.referredBy.email}
                                onClick={() =>
                                  setSheet({ type: "profile", row: profile.referredBy })
                                }
                                variant="product-inline-link"
                                size="inline-link"
                              >
                                <span className="min-w-0 truncate">{profile.referredBy.email}</span>
                              </Button>
                            ) : (
                              "-"
                            )}
                          </dd>
                        </div>
                      )}
                      {profileLink && (
                        <div className="grid grid-cols-[104px_minmax(0,1fr)] items-center gap-3">
                          <dt className="text-product-text-secondary">Referral link</dt>
                          <dd className="flex min-w-0 items-center gap-1.5">
                            <span className="min-w-0 flex-1 truncate" title={profileLink}>
                              {profileLink}
                            </span>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              className="shrink-0"
                              aria-label="Copy referral link"
                              onClick={() => copyText(profileLink, "sheet")}
                            >
                              <HugeiconsIcon
                                icon={copiedId === "sheet" ? Tick01Icon : CopyIcon}
                                aria-hidden="true"
                              />
                            </Button>
                          </dd>
                        </div>
                      )}
                    </dl>
                    {isForm && canManage && profile.submissionStatus !== "PARTIAL" && (
                      <ApplicationReview
                        key={profile.id}
                        id={waitlist.id}
                        response={profile.id}
                        onSaved={invalidateDashboardData}
                      />
                    )}
                    {isForm && profile.editRevision > 0 && (
                      <Disclosure
                        className="my-3 text-sm"
                        title={<>Revision {profile.editRevision} · Review connected records</>}
                      >
                        {profile.editHistory?.map((item) => (
                          <p key={item.revision}>
                            {formatDate(item.at)} · {item.fields.join(", ")}
                          </p>
                        ))}
                      </Disclosure>
                    )}
                    {isForm && canManage && profile.editUntil && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          const res = await fetch("/api/wait-lists/" + waitlist.id + "/views", {
                            method: "POST",
                            body: JSON.stringify({ revoke: profile.id }),
                          });
                          if (res.ok) {
                            setSheet(null);
                            void refetch();
                            toast.success("Edit link revoked.");
                          } else toast.error("Could not revoke access.");
                        }}
                      >
                        Revoke edit link
                      </Button>
                    )}
                    <FormResponsesDrawerSection
                      projectName={waitlist.name}
                      profile={profile}
                      fieldDefs={formFieldDefs}
                    />
                  </div>
                </>
              )}
              {sheet?.type === "export" && (
                <>
                  <SheetHeader>
                    <SheetTitle>Export {isForm ? "responses" : "signups"}</SheetTitle>
                    <SheetDescription>
                      Choose columns. Exports the current search and filters.
                    </SheetDescription>
                  </SheetHeader>
                  <div className="grid gap-1 px-4 pb-4">
                    <div className="flex gap-1 pb-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setExportColumns(allExportColumns.map((column) => column.key))
                        }
                      >
                        Select all
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setExportColumns([])}>
                        Clear
                      </Button>
                    </div>
                    {isForm && (
                      <Button
                        variant="outline"
                        disabled={exporting}
                        onClick={() => exportCsv("answers")}
                      >
                        Download answer history
                      </Button>
                    )}
                    {isForm && formFieldDefs.some((f) => f.type === "group") && (
                      <Button
                        variant="outline"
                        disabled={exporting}
                        onClick={() => exportCsv("groups")}
                      >
                        Download group entries
                      </Button>
                    )}
                    {allExportColumns.map((column) => (
                      <Label key={column.key} className="flex items-center gap-3 py-1.5">
                        <Checkbox
                          checked={exportColumns.includes(column.key)}
                          onCheckedChange={(checked) =>
                            setExportColumns((current) => {
                              const selected = current ?? exportColumns;
                              const next = new Set(
                                checked
                                  ? [...selected, column.key]
                                  : selected.filter((key) => key !== column.key),
                              );
                              return allExportColumns
                                .map((item) => item.key)
                                .filter((key) => next.has(key));
                            })
                          }
                        />
                        <span>{column.label}</span>
                      </Label>
                    ))}
                    <Button
                      onClick={exportCsv}
                      disabled={exporting || exportColumns.length === 0 || isUpdating}
                      aria-busy={exporting}
                    >
                      <HugeiconsIcon icon={Download01Icon} aria-hidden="true" />
                      {exporting
                        ? "Preparing export…"
                        : `Download CSV${exportColumns.length ? ` (${exportColumns.length} columns)` : ""}`}
                    </Button>
                  </div>
                </>
              )}
              {sheet?.type === "import" && (
                <>
                  <SheetHeader>
                    <SheetTitle>Import signups</SheetTitle>
                    <SheetDescription>
                      Email is required. Country, points, referral code, referred-by, verified and
                      joined date are optional.
                    </SheetDescription>
                  </SheetHeader>
                  <div className="grid gap-3 px-4 pb-4">
                    <a
                      className="text-sm font-medium underline underline-offset-4"
                      href={`data:text/csv;charset=utf-8,${encodeURIComponent(IMPORT_TEMPLATE_CSV)}`}
                      download="waitlyze-import-template.csv"
                    >
                      Download the CSV template
                    </a>
                    <form onSubmit={runImport} className="grid gap-3">
                      <Input
                        id="audience-import-file"
                        ref={importFile}
                        className="hidden"
                        onChange={(e) => setFileName(e.target.files?.[0]?.name || "")}
                        name="file"
                        type="file"
                        accept=".csv,text/csv"
                        disabled={importing}
                        aria-label="CSV file to import"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        disabled={importing}
                        onClick={() => importFile.current?.click()}
                      >
                        <span className="truncate">{fileName || "Choose CSV file"}</span>
                      </Button>
                      <Button type="submit" disabled={importing || !fileName} aria-busy={importing}>
                        {importing ? "Importing…" : "Import"}
                      </Button>
                    </form>
                    {importPlanError && (
                      <div className="grid gap-2" role="alert">
                        <p className="m-0 text-sm text-product-danger-text">{importPlanError}</p>
                        <UpgradeButton
                          label={canManageBilling ? "Compare Pro plans" : "See Pro plans"}
                          feature="Additional signups"
                          canManageBilling={canManageBilling}
                          workspaceId={waitlist.workspaceId}
                          size="md"
                        />
                      </div>
                    )}
                  </div>
                </>
              )}
            </SheetContent>
          </Sheet>

          <ConfirmDialog
            open={bulkConfirm === "offboard"}
            onOpenChange={(open) => {
              if (!open && !bulkPending) setBulkConfirm(null);
            }}
            title={`Offboard ${selectedIds.length.toLocaleString()} signup${selectedIds.length === 1 ? "" : "s"}?`}
            description={
              "Offboarding keeps every row - position, points, and referral history stay exactly as they are - " +
              "and stops marketing emails immediately. Confirmation and other transactional emails are unaffected. " +
              "Where an offboarding template exists, each newly offboarded signup gets one goodbye email. " +
              "An Undo option appears for 30 seconds afterwards and re-enables updates only for the signups just offboarded."
            }
            confirmLabel={`Offboard ${selectedIds.length.toLocaleString()} signup${selectedIds.length === 1 ? "" : "s"}`}
            pendingLabel="Offboarding…"
            variant="outline"
            onConfirm={() => runBulk("offboard")}
          />

          <Dialog
            open={bulkConfirm === "delete"}
            onOpenChange={(open) => {
              if (!open && !bulkPending) {
                setBulkConfirm(null);
                setDeleteTyped("");
              }
            }}
          >
            <DialogContent className="sm:max-w-md">
              <DialogTitle>
                Delete {selectedIds.length.toLocaleString()} {isForm ? "response" : "signup"}
                {selectedIds.length === 1 ? "" : "s"}?
              </DialogTitle>
              <DialogDescription>
                This permanently removes the selected rows. There is no undo.
              </DialogDescription>
              {!isForm && (
                <ul className="list-disc space-y-1.5 pl-5 text-sm text-product-text-secondary">
                  <li>
                    Verification history, broadcast records, and automation runs for these signups
                    are removed with them.
                  </li>
                  <li>
                    Referral edges vanish with the rows: signups referred by deleted members lose
                    their “referred by” link and count as direct joins.
                  </li>
                  <li>
                    Referrers keep points they already earned; the append-only points ledger retains
                    its entries without pointing at anyone.
                  </li>
                </ul>
              )}
              <Label className="grid gap-2">
                <span>
                  Type <strong className="tabular-nums">{selectedIds.length}</strong> to confirm
                </span>
                <Input
                  value={deleteTyped}
                  onChange={(event) => setDeleteTyped(event.target.value)}
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder={String(selectedIds.length)}
                  aria-label={`Type ${selectedIds.length} to confirm deletion`}
                />
              </Label>
              <div className="product-actions">
                <DialogClose render={<Button variant="outline" />} disabled={bulkPending}>
                  Cancel
                </DialogClose>
                <Button
                  variant="destructive"
                  disabled={bulkPending || deleteTyped.trim() !== String(selectedIds.length)}
                  onClick={() => runBulk("delete")}
                >
                  {bulkPending
                    ? "Deleting…"
                    : `Delete ${selectedIds.length.toLocaleString()} ${isForm ? "response" : "signup"}${selectedIds.length === 1 ? "" : "s"}`}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </>
      )}
    </section>
  );
}
