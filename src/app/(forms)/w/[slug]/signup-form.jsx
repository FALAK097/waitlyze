"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { ConversationalForm } from "@/components/forms/conversational-form";
import {
  trackConversionEvent,
  waitForConversionTracking,
} from "@/components/forms/conversion-tracking";
import {
  PrivateResponse,
  PrivateLink,
  DraftControls,
  requestResponse,
  clearLocal,
  LocalDraftRecovery,
} from "@/components/forms/private-response";
import { RichFieldInput } from "@/components/forms/rich-field-inputs";
import { useFormVisit } from "@/components/forms/use-form-visit";
import { ReferralCockpitExtras } from "@/components/product/referral-cockpit";
import { ShareButtons } from "@/components/product/share-buttons";
import { StatusBadge } from "@/components/product/waitlist-page-content";
import { PhoneInput } from "@/components/reui/phone-input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Disclosure } from "@/components/ui/disclosure";
import { Input } from "@/components/ui/input";
import {
  contactIndex,
  validatePhoneNumber,
  evaluateFormLogic,
  makeFormSteps,
  pickHiddenFields,
  sanitizeCustomFieldAnswers,
} from "@/lib/campaigns/form-rules.mjs";
import { describeRule } from "@/lib/campaigns/logic-review.mjs";
import { recallText } from "@/lib/forms/answer-recall.mjs";
import { questionDefaults } from "@/lib/forms/defaults.mjs";
import { focusField } from "@/lib/forms/focus-field.js";
import { orderFieldOptions } from "@/lib/forms/option-order.mjs";
import { cn } from "@/lib/utils";
import { collectAttribution } from "@/utils/attribution";

const control =
  "h-12 min-h-12 min-w-0 flex-1 rounded-wl border border-wl-input-border bg-wl-input px-4 text-wl-input-text focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wl-accent";
const checkboxControl =
  "mt-px size-4 rounded-sm border-wl-input-border bg-wl-input text-wl-button-text data-checked:border-wl-accent data-checked:bg-wl-accent focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wl-accent";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function safeCtaHref(raw) {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  return /^(\/(?!\/)|https:\/\/\S+\.\S+)/i.test(trimmed) ? trimmed : null;
}

function hasAnswerValue(field, value) {
  if (field.type === "statement" || field.type === "hidden") return true;
  if (field.type === "checkbox" || field.type === "consent") return value === true;
  if (field.type === "multiselect" || field.type === "ranking")
    return Array.isArray(value) && value.length > 0;
  if (field.type === "rating") return typeof value === "number" && value >= 1;
  if (field.type === "nps" || field.type === "scale")
    return value !== "" && value != null && Number.isFinite(Number(value));
  if (field.type === "file")
    return Array.isArray(value)
      ? value.length > 0
      : Boolean(value && typeof value === "object" && value.key);
  if (field.type === "address")
    return Boolean(value && typeof value === "object" && (value.line1 || value.city));
  if (field.type === "daterange")
    return Boolean(value && typeof value === "object" && (value.start || value.end));
  return typeof value === "string"
    ? value.trim().length > 0
    : value != null && String(value).trim().length > 0;
}

/** Public waitlist and form runtime: validates input, submits responses, and renders confirmations or branching endings. */
export function SignupForm(props) {
  return (
    <Suspense fallback={<div className="w-full text-wl-text" aria-label="Loading form" />}>
      {props.kind === "FORM" && !props.preview ? (
        <PrivateResponse {...props}>
          {(initialDraft) => <SignupFormInner {...props} initialDraft={initialDraft} />}
        </PrivateResponse>
      ) : (
        <SignupFormInner {...props} />
      )}
    </Suspense>
  );
}

// Cloudflare Turnstile widget (explicit render). Reports the token up; the
// server verifies it before any DB work. Renders nothing without a site key.
function TurnstileWidget({ siteKey, onToken }) {
  const [attempt, setAttempt] = useState(0);
  if (!siteKey) return null;
  return (
    <TurnstileAttempt
      key={`${siteKey}:${attempt}`}
      siteKey={siteKey}
      onToken={onToken}
      onRetry={() => setAttempt((current) => current + 1)}
    />
  );
}

function TurnstileAttempt({ siteKey, onToken, onRetry }) {
  const containerRef = useRef(null);
  const onTokenRef = useRef(onToken);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    onTokenRef.current = onToken;
  }, [onToken]);

  useEffect(() => {
    let widgetId = null;
    let cancelled = false;

    const handleScriptError = () => {
      if (!cancelled) setFailed(true);
    };
    const render = () => {
      if (cancelled || !containerRef.current || !window.turnstile || widgetId !== null) return;
      try {
        widgetId = window.turnstile.render(containerRef.current, {
          sitekey: siteKey,
          callback: (token) => onTokenRef.current(token),
          "expired-callback": () => onTokenRef.current(""),
          "error-callback": () => {
            onTokenRef.current("");
            if (!cancelled) setFailed(true);
          },
        });
      } catch {
        if (!cancelled) setFailed(true);
      }
    };

    const removeWidget = () => {
      if (widgetId !== null && window.turnstile?.remove) {
        try {
          window.turnstile.remove(widgetId);
        } catch {
          // Widget may already have been torn down.
        }
      }
      widgetId = null;
    };

    if (window.turnstile) {
      render();
    } else {
      let script = document.querySelector('script[data-waitlyze-turnstile="1"]');
      if (!script) {
        script = document.createElement("script");
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        script.dataset.waitlyzeTurnstile = "1";
      }
      script.addEventListener("load", render);
      script.addEventListener("error", handleScriptError, { once: true });
      if (!script.isConnected) document.head.appendChild(script);
      return () => {
        cancelled = true;
        script.removeEventListener("load", render);
        script.removeEventListener("error", handleScriptError);
        removeWidget();
      };
    }
    return () => {
      cancelled = true;
      removeWidget();
    };
  }, [siteKey]);

  if (failed) {
    return (
      <div className="mt-3">
        <p className="text-caption text-wl-muted" role="alert">
          Verification couldn’t load. Check your connection or content blocker and try again.
        </p>
        <Button
          type="button"
          variant="public-link-action"
          size="public-link-action"
          onClick={() => {
            onTokenRef.current("");
            onRetry();
          }}
        >
          Retry verification
        </Button>
      </div>
    );
  }
  return <div ref={containerRef} className="mt-3" />;
}

function PhoneField({ idBase, formConfig, phone, onPhoneChange }) {
  return (
    <div className="mt-3">
      <label className="mb-2 block text-caption font-bold" htmlFor={`${idBase}-phone`}>
        Phone number{formConfig.requirePhone ? " *" : ""}
      </label>
      <PhoneInput
        inputId={`${idBase}-phone`}
        name="phone"
        value={phone}
        onChange={(next) => onPhoneChange(typeof next === "string" ? next : "")}
        required={formConfig.requirePhone === true}
        inputClassName={cn(
          control,
          "w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wl-accent",
        )}
        selectClassName={cn(
          control,
          "max-w-32 flex-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wl-accent",
        )}
      />
      {phone && validatePhoneNumber(phone, formConfig) && (
        <p role="alert" className="mt-1 text-sm text-red-600">
          {validatePhoneNumber(phone, formConfig)}
        </p>
      )}
    </div>
  );
}

function ConsentField({ formConfig, checked, onCheckedChange }) {
  return (
    <label className="mt-3 flex items-start gap-2.5 text-caption leading-relaxed font-normal text-wl-muted">
      <Checkbox
        className={checkboxControl}
        name="marketingConsent"
        value="on"
        checked={checked}
        onCheckedChange={(val) => onCheckedChange?.(val === true)}
      />
      <span>{formConfig.consentLabel}</span>
    </label>
  );
}

function ResultStat({ label, value }) {
  return (
    <p className="flex w-full max-w-md justify-between border-y border-wl-text/15 py-4">
      <span>{label}</span>
      <strong>{value}</strong>
    </p>
  );
}

function ReferralShareBlock({
  statusPage,
  result,
  referralId,
  copied,
  onCopyReferralLink,
  onTrackShare,
  waitListId,
}) {
  return (
    <div className="mt-6 grid w-full max-w-md gap-2.5">
      <p className="m-0 text-sm text-wl-muted">{statusPage.shareMessage}</p>
      <label className="text-caption font-bold" htmlFor={referralId}>
        Your referral link
      </label>
      <div className="flex gap-2 max-sm:flex-col">
        <Input
          className={control}
          id={referralId}
          value={result.referralLink}
          readOnly
          onFocus={(event) => event.target.select()}
        />
        <Button
          variant="public-action"
          size="public-action"
          type="button"
          onClick={onCopyReferralLink}
        >
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      {statusPage.shareChannels.length > 0 && (
        <ShareButtons
          channels={statusPage.shareChannels}
          message={`${statusPage.shareMessage} ${result.referralLink}`}
          link={result.referralLink}
          subject={statusPage.heading}
          onShare={onTrackShare}
        />
      )}
      {result.referralCode ? (
        <ReferralCockpitExtras
          waitListId={waitListId}
          code={result.referralCode}
          statusPage={statusPage}
        />
      ) : null}
    </div>
  );
}

function ResultHeader({ result, statusPage, brand, resultTitleId }) {
  const headingPx = typeof brand?.headingSize === "number" ? brand.headingSize : null;
  return (
    <>
      <StatusBadge pending={result.pending} iconStyle={statusPage.iconStyle} className="mb-4" />
      <h2
        className={cn(
          "my-4 max-w-ch14 font-wl-heading leading-none tracking-tight text-balance",
          headingPx == null ? "text-3xl" : "wl-type-h1",
        )}
        style={headingPx == null ? undefined : { "--wl-h1": `${headingPx}px` }}
        id={resultTitleId}
      >
        {result.heading}
      </h2>
      {result.body ? <p className="mb-5 max-w-md text-wl-muted">{result.body}</p> : null}
      {result.notice ? (
        <p className="mb-4 max-w-md text-sm font-medium text-wl-text" role="status">
          {result.notice}
        </p>
      ) : null}
    </>
  );
}

function SignupResult({
  result,
  statusPage,
  showReferrals,
  brand,
  resultTitleId,
  referralId,
  copied,
  onCopyReferralLink,
  onTrackShare,
  waitListId,
  kind,
}) {
  const bodyPx = typeof brand?.bodySize === "number" ? brand.bodySize : null;
  const allowReferralBlock =
    result.endingShowReferralCard != null
      ? result.endingShowReferralCard && Boolean(result.referralLink)
      : showReferrals && statusPage.showReferralLink && Boolean(result.referralLink);
  const safeCta = safeCtaHref(result.buttonUrl);
  const showWaitlistStats = kind !== "FORM" || result.endingShowReferralCard === true;

  return (
    <section
      className={cn(
        "grid w-full justify-items-center text-center text-wl-text",
        bodyPx != null && "wl-type-body",
        statusPage.layout === "card" && "rounded-wl bg-wl-surface p-6 md:p-10",
      )}
      style={bodyPx != null ? { "--wl-body": `${bodyPx}px` } : undefined}
      aria-labelledby={resultTitleId}
    >
      <ResultHeader
        result={result}
        statusPage={statusPage}
        brand={brand}
        resultTitleId={resultTitleId}
      />
      {safeCta && result.buttonLabel ? (
        <div className="mb-4">
          <a
            referrerPolicy="no-referrer"
            href={safeCta}
            className="inline-flex h-12 items-center justify-center rounded-wl bg-wl-button px-6 text-sm font-bold text-wl-button-text no-underline transition hover:opacity-90"
          >
            {result.buttonLabel}
          </a>
        </div>
      ) : null}
      {showWaitlistStats &&
      statusPage.showPosition &&
      !result.hideCounts &&
      result.position != null ? (
        <ResultStat label="Your position" value={`#${result.position}`} />
      ) : null}
      {kind === "FORM" && statusPage.showScore && (
        <ResultStat
          label={statusPage.scoreLabel || "Your points"}
          value={String(result.score ?? 0)}
        />
      )}
      {kind !== "FORM" && result.verified && !result.hideCounts && result.showPoints ? (
        <ResultStat label="Your points" value={String(result.points)} />
      ) : null}
      {showWaitlistStats &&
      result.verified &&
      !result.hideCounts &&
      result.showProgress &&
      result.nextReward != null ? (
        <p className="m-0 w-full max-w-md text-sm leading-relaxed text-wl-muted">
          {result.nextReward.remaining} more referral
          {result.nextReward.remaining === 1 ? "" : "s"} to unlock{" "}
          <strong className="text-wl-text">{result.nextReward.reward}</strong>
        </p>
      ) : null}
      {showReferrals && statusPage.showReferralCount && !result.hideCounts ? (
        <ResultStat label="Friends joined" value={String(result.referralCount)} />
      ) : null}
      {allowReferralBlock ? (
        <ReferralShareBlock
          statusPage={statusPage}
          result={result}
          referralId={referralId}
          copied={copied}
          onCopyReferralLink={onCopyReferralLink}
          onTrackShare={onTrackShare}
          waitListId={waitListId}
        />
      ) : null}
    </section>
  );
}

function ClosedBanner({ heading, body, embedStyle }) {
  return (
    <div
      className="grid w-full gap-2 rounded-wl border border-wl-input-border bg-wl-surface p-6 text-center text-wl-text"
      style={embedStyle}
    >
      <h3 className="m-0 font-wl-heading text-xl font-bold">
        {heading || "Submissions are closed"}
      </h3>
      {body ? <p className="m-0 text-sm text-wl-muted">{body}</p> : null}
    </div>
  );
}

function SignupFormInner({
  revision,
  initialDraft,
  slug,
  waitListId,
  kind = "WAITLIST",
  showReferrals,
  formConfig: originalForm,
  statusPage,
  brand,
  turnstileSiteKey = "",
  pageHeading = "",
  embedTheme = "light",
  compact = false,
  lifecycle = null,
  preview = false,
  showPreviewTrace = true,
  optionSeed = "",
}) {
  const [full, setFull] = useState({});
  const refreshChoices = useCallback(
    async (signal) => {
      if (
        preview ||
        kind !== "FORM" ||
        !originalForm.customFields?.some((f) => Object.keys(f.capacities || {}).length)
      )
        return;
      const r = await fetch("/api/v1/forms/availability?id=" + encodeURIComponent(waitListId), {
        signal,
      });
      if (r.ok) {
        const data = await r.json();
        if (!signal?.aborted) setFull(data);
      }
    },
    [preview, kind, originalForm, waitListId],
  );
  useEffect(() => {
    const controller = new AbortController();
    refreshChoices(controller.signal).catch(() => {});
    return () => controller.abort();
  }, [refreshChoices]);
  const formConfig = useMemo(
    () => ({
      ...originalForm,
      customFields: originalForm.customFields?.map((f) => ({ ...f, fullKeys: full[f.id] || [] })),
    }),
    [originalForm, full],
  );
  const [activeStep, setActiveStep] = useState(null);
  const emailId = useId();
  const referralId = useId();
  const resultTitleId = useId();
  const searchParams = useSearchParams();
  const referralCode = searchParams.get("r");

  const [busy, setBusy] = useState(false);
  const [fieldError, setFieldError] = useState({ id: "", message: "" });
  const [emailError, setEmailError] = useState("");
  const [result, setResult] = useState(null);
  const [correction, setCorrection] = useState(null);
  const correctionLink = correction ? (
    <PrivateLink slug={slug} token={correction.token} expires={correction.expires} />
  ) : null;
  const [copied, setCopied] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [email, setEmail] = useState(initialDraft?.email || "");
  const [phone, setPhone] = useState(initialDraft?.phone || "");
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [storedAnswers, setAnswers] = useState(initialDraft?.answers || {});
  const answers = useMemo(
    () => questionDefaults(formConfig, storedAnswers),
    [formConfig, storedAnswers],
  );
  const [step, setStep] = useState(initialDraft?.step ?? 0);
  const pendingSave = useRef(null);
  const [resetKey, setResetKey] = useState(0);
  const [hydratedDraft, setHydratedDraft] = useState(false);
  const [staleLocalDraft, setStaleLocalDraft] = useState(null);
  const staleDraftRef = useRef(false);

  const submissionPolicy = formConfig.submissionPolicy || "unique_email";
  const collectEmail = submissionPolicy !== "anonymous" && formConfig.collectEmail !== false;
  const requireEmail = collectEmail && formConfig.requireEmail !== false;
  const collectPhone = formConfig.collectPhone === true || formConfig.requirePhone === true;
  const customFields = useMemo(
    () => (Array.isArray(formConfig.customFields) ? formConfig.customFields : []),
    [formConfig.customFields],
  );
  const presentationMode = formConfig.presentationMode || "classic";
  const isStepFlow =
    !compact && (presentationMode === "conversational" || presentationMode === "multistep");

  const hiddenFieldsMap = useMemo(() => {
    const map = { ...initialDraft?.hiddenFields };
    const declared = Array.isArray(formConfig.hiddenFields) ? formConfig.hiddenFields : [];
    for (const item of declared) {
      if (!item?.paramName) continue;
      const fromUrl = searchParams.get(item.paramName);
      const val = fromUrl != null ? fromUrl : item.defaultValue || "";
      if (val && !initialDraft) map[item.paramName] = val.slice(0, 500);
    }
    for (const field of customFields) {
      if (field.type === "hidden") {
        const key = field.paramName || field.id;
        const fromUrl = searchParams.get(key);
        if (fromUrl) map[key] = fromUrl.slice(0, 500);
      }
    }
    return pickHiddenFields({ hiddenFields: map }, formConfig);
  }, [formConfig, customFields, searchParams, initialDraft]);

  // Restore local draft and URL query prefill once after mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (preview) return;
    if (initialDraft) {
      setHydratedDraft(true);
      return;
    }
    let restoredAnswers = {};
    let restoredEmail = "";
    let restoredPhone = "";
    let restoredConsent = false;
    try {
      const raw = localStorage.getItem(`waitlyze:draft:${waitListId}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.updatedAt < Date.now() - 604800000) clearLocal(waitListId);
        else if (parsed && typeof parsed === "object") {
          if (kind === "FORM" && Number.isInteger(revision) && parsed.revision !== revision) {
            staleDraftRef.current = true;
            setStaleLocalDraft(parsed);
            setHydratedDraft(false);
            return;
          }
          if (Number.isInteger(parsed.step) && parsed.step >= 0) setStep(parsed.step);
          if (parsed.answers && typeof parsed.answers === "object")
            restoredAnswers = parsed.answers;
          if (typeof parsed.email === "string") restoredEmail = parsed.email;
          if (typeof parsed.phone === "string") restoredPhone = parsed.phone;
          if (typeof parsed.marketingConsent === "boolean") {
            restoredConsent = parsed.marketingConsent;
          }
        }
      }
    } catch {
      // Ignore invalid stored draft
    }

    const urlEmail = searchParams.get("email");
    const urlPhone = searchParams.get("phone");
    if (urlEmail) restoredEmail = urlEmail.slice(0, 320);
    if (urlPhone) restoredPhone = urlPhone.slice(0, 40);

    for (const field of customFields) {
      if (
        field.type === "consent" ||
        field.type === "signature" ||
        field.type === "matrix" ||
        field.type === "file" ||
        field.type === "statement" ||
        field.type === "hidden"
      )
        continue;
      const rawParam =
        (field.paramName ? searchParams.get(field.paramName) : null) ?? searchParams.get(field.id);
      if (rawParam == null || rawParam === "") continue;
      if (field.type === "checkbox" || field.type === "consent") {
        restoredAnswers[field.id] = ["1", "true", "yes", "on"].includes(rawParam.toLowerCase());
      } else if (field.type === "multiselect" || field.type === "ranking") {
        const allowed = new Set(Array.isArray(field.options) ? field.options : []);
        let supplied = rawParam.split(",");
        try {
          const parsed = JSON.parse(rawParam);
          if (Array.isArray(parsed) && parsed.every((v) => typeof v === "string"))
            supplied = parsed;
        } catch {
          /* Legacy comma-separated link. */
        }
        const picked = [
          ...new Set(
            supplied.map((item) => item.trim()).filter((item) => item && allowed.has(item)),
          ),
        ];
        if (picked.length > 0) restoredAnswers[field.id] = picked;
      } else if (field.type === "rating" || field.type === "nps" || field.type === "scale") {
        const num = Number.parseInt(rawParam, 10);
        if (Number.isFinite(num)) restoredAnswers[field.id] = num;
      } else {
        restoredAnswers[field.id] = rawParam;
      }
    }

    setAnswers(restoredAnswers);
    if (restoredEmail) setEmail(restoredEmail);
    if (restoredPhone) setPhone(restoredPhone);
    if (restoredConsent) setMarketingConsent(restoredConsent);
    setHydratedDraft(true);
  }, [preview, waitListId, searchParams, customFields, initialDraft, revision, kind]);

  const logic = useMemo(
    () => evaluateFormLogic(formConfig, answers, hiddenFieldsMap),
    [formConfig, answers, hiddenFieldsMap],
  );
  const visibleCustomFields = useMemo(
    () =>
      customFields.filter(
        (field) => field.type !== "hidden" && !logic.hiddenFieldIds.has(field.id),
      ),
    [customFields, logic.hiddenFieldIds],
  );

  const displayText = (text, targetId, systemOverride) =>
    recallText(text, formConfig, answers, hiddenFieldsMap, logic.hiddenFieldIds, targetId, {
      score: logic.bonusPoints,
      calculations: logic.calculations.values,
      ...systemOverride,
    });
  const displayFields = visibleCustomFields.map((field) => {
    const ordered = orderFieldOptions(field, preview ? "" : optionSeed);
    return {
      ...ordered,
      required: logic.requiredOverrides.get(ordered.id) ?? ordered.required,
      label: displayText(ordered.label, ordered.id) || "Question",
      description: ordered.description ? displayText(ordered.description, ordered.id) : "",
    };
  });

  // Restore before writing, including on step-by-step forms.
  const sessionRef = useRef(null);
  const completedDraftRef = useRef(false);
  const session = useCallback(() => {
    if (sessionRef.current) return sessionRef.current;
    const tokenKey = `waitlyze:draft:${waitListId}:token`;
    let hypeSession = crypto.randomUUID();
    const draft = completedDraftRef.current ? null : initialDraft;
    let visitId = draft?.visitId || crypto.randomUUID();
    let resumeToken = draft?.token || crypto.randomUUID();
    try {
      hypeSession = localStorage.getItem("hypeSession") || hypeSession;
      resumeToken = draft?.token || localStorage.getItem(tokenKey) || resumeToken;
      localStorage.setItem("hypeSession", hypeSession);
      localStorage.setItem(tokenKey, resumeToken);
      if (kind === "FORM") {
        visitId = draft?.visitId || localStorage.getItem(tokenKey + ":visit") || visitId;
        localStorage.setItem(tokenKey + ":visit", visitId);
      }
    } catch {
      // Third-party embeds may have no storage access.
    }
    sessionRef.current = { hypeSession, resumeToken, visitId };
    return sessionRef.current;
  }, [waitListId, initialDraft, kind]);
  const reach = useFormVisit({
    waitListId,
    revision,
    session,
    enabled:
      kind === "FORM" &&
      !preview &&
      !result &&
      hydratedDraft &&
      !searchParams.has("test") &&
      !searchParams.has("preview"),
    step: isStepFlow ? activeStep : "page",
  });

  useEffect(() => {
    if (
      !hydratedDraft ||
      staleDraftRef.current ||
      busy ||
      result ||
      compact ||
      typeof window === "undefined"
    )
      return undefined;
    const draftKey = `waitlyze:draft:${waitListId}`;
    try {
      localStorage.setItem(
        draftKey,
        JSON.stringify({
          revision,
          step,
          answers,
          email,
          phone,
          marketingConsent,
          updatedAt: Date.now(),
          fields: customFields.map(({ id, label, type, group, matrixRows }) => ({
            id,
            label,
            type,
            group,
            matrixRows,
          })),
        }),
      );
    } catch {
      // Ignore quota errors
    }
    if (!formConfig.enablePartialSubmissions) return undefined;

    let cancelled = false;
    const timer = setTimeout(async () => {
      await pendingSave.current;
      if (cancelled) return;
      const { hypeSession, resumeToken, visitId } = session();
      const hasAnyAnswer = Object.keys(answers).length > 0 || email.trim().length > 0;
      if (!hasAnyAnswer) return;
      const serialized = visibleCustomFields
        .filter((field) => field.type !== "hidden" && field.type !== "statement")
        .map((field) => ({ id: field.id, value: answers[field.id] }));

      pendingSave.current = fetch("/api/v1/sign_up/partial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          waitListId,
          hypeSession,
          resumeToken,
          visitId,
          ...(kind === "FORM" && Number.isInteger(revision) && revision > 0
            ? { visitRevision: revision }
            : {}),
          phone,
          step,
          email: email.trim(),
          customFields: serialized,
          hiddenFields: hiddenFieldsMap,
        }),
      })
        .catch(() => {})
        .finally(() => {
          pendingSave.current = null;
        });
    }, 1200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    session,
    kind,
    revision,
    customFields,
    step,
    hydratedDraft,
    busy,
    result,
    compact,
    answers,
    email,
    phone,
    marketingConsent,
    waitListId,
    formConfig.enablePartialSubmissions,
    visibleCustomFields,
    hiddenFieldsMap,
  ]);

  const turnstileSiteKeyResolved =
    turnstileSiteKey.trim() ||
    (typeof formConfig.turnstileSiteKey === "string" ? formConfig.turnstileSiteKey.trim() : "");
  const turnstileOn =
    !preview && formConfig.requireTurnstile === true && turnstileSiteKeyResolved !== "";
  const embedStyle =
    embedTheme === "dark"
      ? {
          "--wl-surface": "#101913",
          "--wl-text": "#f1f5f2",
          "--wl-input": "#18251d",
          "--wl-input-border": "#496251",
          "--wl-input-text": "#f1f5f2",
          backgroundColor: "#101913",
          borderRadius: "8px",
          padding: "8px",
        }
      : compact
        ? { padding: "4px" }
        : undefined;

  const setAnswer = (fieldId, nextVal) => {
    setAnswers((prev) => ({ ...prev, [fieldId]: nextVal }));
    setFieldError((prev) => (prev.id === fieldId ? { id: "", message: "" } : prev));
  };

  async function submitPayload(formElement = null) {
    if (formElement?.querySelector('input[type="file"][aria-busy="true"]')) {
      toast.error("Wait for your files to finish uploading.");
      return;
    }
    const emailValue = email.trim();
    if (
      collectEmail &&
      ((requireEmail && !emailValue) || (emailValue && !EMAIL_PATTERN.test(emailValue)))
    ) {
      setEmailError(
        emailValue ? "Enter a valid email address." : "Please enter your email address.",
      );
      document.getElementById(emailId)?.focus();
      return;
    }
    setEmailError("");
    if (collectPhone && validatePhoneNumber(phone, formConfig)) {
      document.getElementById(emailId + "-phone")?.focus();
      toast.error(validatePhoneNumber(phone, formConfig));
      return;
    }
    for (const field of displayFields) {
      if (field.required && !hasAnswerValue(field, answers[field.id])) {
        setFieldError({ id: field.id, message: `Please complete “${field.label}”.` });
        focusField(field.id);
        return;
      }
    }
    const labelById = new Map(displayFields.map((field) => [field.id, field.label]));
    const validationFormConfig = {
      ...formConfig,
      customFields: customFields.map((field) =>
        labelById.has(field.id) ? { ...field, label: labelById.get(field.id) } : field,
      ),
    };
    const checked = sanitizeCustomFieldAnswers(
      validationFormConfig,
      visibleCustomFields.map((field) => ({ id: field.id, value: answers[field.id] })),
      { hiddenFields: hiddenFieldsMap },
    );
    if (checked.error) {
      setFieldError({ id: checked.errorFieldId || "", message: checked.error });
      if (checked.errorFieldId) focusField(checked.errorFieldId);
      else toast.error(checked.error);
      return;
    }
    setFieldError({ id: "", message: "" });
    if (preview) {
      if (kind === "FORM" && statusPage.postSignupBehavior === "no-change") {
        setAnswers({});
        setEmail("");
        setPhone("");
        setMarketingConsent(false);
        setStep(0);
        setResetKey((key) => key + 1);
        toast.success(statusPage.toastMessage || "Response submitted.");
        return;
      }
      const ending = formConfig.endingScreens?.find((item) => item.id === logic.endingId);
      setResult({
        heading: displayText(ending?.title) || displayText(statusPage.heading),
        body: displayText(ending?.body) ?? displayText(statusPage.body),
        score: logic.bonusPoints,
        notice: "Preview complete. No response was saved.",
      });
      return;
    }
    if (turnstileOn && !turnstileToken) {
      toast.error("Complete the security check and try again.");
      return;
    }

    setBusy(true);
    try {
      const draftKey = `waitlyze:draft:${waitListId}`;
      const { hypeSession, resumeToken, visitId } = session();
      const serializedAnswers = visibleCustomFields
        .filter((field) => field.type !== "statement")
        .map((field) => ({ id: field.id, value: answers[field.id] }));

      await pendingSave.current;
      const response = await fetch("/api/v1/sign_up", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(collectEmail && email.trim() ? { email: email.trim() } : {}),
          marketingConsent,
          visitId,
          ...(kind === "FORM" && Number.isInteger(revision) && revision > 0
            ? { visitRevision: revision }
            : {}),
          waitListId,
          hypeSession,
          ...(collectPhone && phone.trim() ? { phone: phone.trim() } : {}),
          ...(serializedAnswers.length > 0 ? { customFields: serializedAnswers } : {}),
          ...(Object.keys(hiddenFieldsMap).length > 0 ? { hiddenFields: hiddenFieldsMap } : {}),
          ...(resumeToken ? { resumeToken } : {}),
          ...(turnstileOn && turnstileToken ? { turnstileToken } : {}),
          ...collectAttribution(waitListId),
          ...(showReferrals && referralCode && /^[A-Za-z0-9_-]{8,256}$/.test(referralCode)
            ? { referralId: referralCode }
            : {}),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (data.code === "CHOICE_FULL") await refreshChoices().catch(() => {});
        if (typeof window !== "undefined" && window.turnstile) {
          try {
            window.turnstile.reset();
          } catch {
            // Reset is best-effort
          }
          setTurnstileToken("");
        }
        throw new Error(data.message || "Couldn't submit your response. Try again.");
      }

      if (data.signUp?.conversionEligible === true) {
        trackConversionEvent(kind === "FORM" ? "form_submit" : "waitlist_signup", {
          waitlist_id: waitListId,
          kind: kind.toLowerCase(),
        });
      }

      completedDraftRef.current = true;
      sessionRef.current = null;
      reach.reset();
      try {
        localStorage.removeItem(draftKey);
        localStorage.removeItem(`${draftKey}:token`);
        localStorage.removeItem(draftKey + ":token:visit");
      } catch {
        // Ignore cleanup errors
      }

      if (
        !data.signUp?.endingScreen?.bookingOnly &&
        statusPage.postSignupBehavior === "no-change"
      ) {
        setCorrection(data.editToken ? { token: data.editToken, expires: data.editUntil } : null);
        if (formElement) formElement.reset();
        setEmail("");
        setPhone("");
        setAnswers({});
        setMarketingConsent(false);
        setResetKey((current) => current + 1);
        setStep(0);
        toast.success(
          kind === "FORM"
            ? statusPage.toastMessage || "Response submitted."
            : "You're on the waitlist.",
        );
        return;
      }

      if (
        !data.signUp?.endingScreen?.bookingOnly &&
        !data.editToken &&
        typeof data.signUp?.redirectUrl === "string" &&
        data.signUp.redirectUrl
      ) {
        await waitForConversionTracking();
        window.location.assign(data.signUp.redirectUrl);
        return;
      }

      const rank = data.signUp?.rank;
      const code = data.signUp?.referralCode;
      const shareBase = kind === "FORM" ? `/f/${slug}` : `/w/${slug}`;
      const referralLink =
        showReferrals && code
          ? `${window.location.origin}${slug ? shareBase : "/"}?r=${encodeURIComponent(code)}`
          : null;
      const verified = data.signUp?.verified === true;
      const returning = data.signUp?.outcome === "returning";
      const summary = data.signUp ?? {};
      const matchedEnding = summary.endingScreen || null;
      const submittedScore = {
        ...(returning ? { calculations: summary.calculations || {} } : {}),
        score:
          typeof summary.qualificationScore === "number"
            ? summary.qualificationScore
            : logic.bonusPoints,
      };

      setResult({
        editToken: data.editToken,
        editUntil: data.editUntil,
        redirectUrl: data.signUp?.redirectUrl,
        heading: matchedEnding
          ? displayText(matchedEnding.title, undefined, submittedScore)
          : verified
            ? displayText(statusPage.heading, undefined, submittedScore)
            : displayText(statusPage.pendingHeading, undefined, submittedScore),
        body: matchedEnding
          ? displayText(matchedEnding.body, undefined, submittedScore)
          : verified
            ? displayText(statusPage.body, undefined, submittedScore)
            : displayText(statusPage.pendingBody, undefined, submittedScore),
        buttonLabel: matchedEnding?.buttonLabel || "",
        buttonUrl: matchedEnding?.buttonUrl || "",
        endingShowReferralCard:
          matchedEnding && typeof matchedEnding.showReferralCard === "boolean"
            ? matchedEnding.showReferralCard
            : null,
        pending: !matchedEnding && !verified && !returning,
        notice: returning
          ? "You're already on this waitlist. Here are your current details."
          : verified || !email.trim()
            ? null
            : `We sent a confirmation link to ${email.trim()}.`,
        position:
          typeof summary.displayRank === "number"
            ? summary.displayRank
            : typeof rank === "number"
              ? rank
              : null,
        referralLink,
        referralCode: code ?? null,
        referralCount: data.signUp?.referralCount ?? 0,
        score: submittedScore.score,
        points: typeof summary.points === "number" ? summary.points : 0,
        nextReward: summary.nextReward ?? null,
        hideCounts: summary.hideCounts === true,
        showPoints: summary.showPoints !== false,
        showProgress: summary.showProgress !== false,
        verified,
      });
      setCopied(false);
      if (formElement) formElement.reset();
      setEmail("");
      setPhone("");
      setAnswers({});
      setMarketingConsent(false);
    } catch (error) {
      toast.error(error.message || "Couldn't submit your response. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function copyReferralLink() {
    if (!result?.referralLink) return;
    try {
      await navigator.clipboard.writeText(result.referralLink);
      fetch("/api/v1/shares", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ waitListId, code: result.referralCode ?? "" }),
      }).catch(() => {});
      setCopied(true);
    } catch {
      toast.error("Copy didn't work - long-press the link to copy it manually.");
    }
  }

  function trackShare() {
    fetch("/api/v1/shares", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ waitListId, code: result.referralCode ?? "" }),
    }).catch(() => {});
  }

  if (lifecycle && lifecycle.open === false) {
    return (
      <ClosedBanner
        heading={lifecycle.closedHeading}
        body={lifecycle.closedBody}
        embedStyle={embedStyle}
      />
    );
  }

  const trace = preview && showPreviewTrace && (
    <div className="mb-3">
      <Disclosure
        className="mb-4"
        variant="panel"
        title={
          <>
            Preview path
            {formConfig.logicRules?.some((rule) => rule.action === "add_points") &&
              " · " + logic.bonusPoints + " points"}
          </>
        }
      >
        <ol className="my-3 list-decimal space-y-1 pl-5">
          {(isStepFlow
            ? makeFormSteps({
                customFields: displayFields,
                contactBefore: formConfig.contactBefore,
                presentationMode,
                collectEmail,
                collectPhone,
                requireConsent: formConfig.requireConsent,
              })
            : [{ id: "form", fields: displayFields }]
          ).map((step) => (
            <li key={step.id}>
              {step.fields.map((field) => field.label).join(" · ") || "Contact details"}
            </li>
          ))}
        </ol>
        {(formConfig.logicRules || [])
          .filter((rule) => logic.matchedIds.includes(rule.id))
          .map((rule) => (
            <p key={rule.id}>{describeRule(formConfig, rule)}</p>
          ))}
        <p>Tags · {logic.tags.join(", ") || "None"}</p>
        <p>
          Ending ·{" "}
          {displayText(
            formConfig.endingScreens?.find((item) => item.id === logic.endingId)?.title,
          ) || displayText(statusPage.heading)}
          {logic.disqualified ? " · Disqualified" : ""}
        </p>
      </Disclosure>
      <div className="flex justify-end gap-2">
        {result && (
          <Button variant="outline" type="button" size="sm" onClick={() => setResult(null)}>
            Back
          </Button>
        )}
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => {
            setResult(null);
            setAnswers({});
            setPhone("");
            setEmail("");
            setMarketingConsent(false);
            setResetKey((key) => key + 1);
          }}
        >
          Reset
        </Button>
      </div>
    </div>
  );
  if (result) {
    return (
      <div className="rounded-lg p-2" style={embedStyle}>
        {trace}
        <SignupResult
          result={result}
          statusPage={statusPage}
          showReferrals={showReferrals}
          brand={brand}
          resultTitleId={resultTitleId}
          referralId={referralId}
          copied={copied}
          onCopyReferralLink={copyReferralLink}
          onTrackShare={trackShare}
          waitListId={waitListId}
          kind={kind}
        />
        {result.editToken && (
          <>
            <PrivateLink slug={slug} token={result.editToken} expires={result.editUntil} />
            {result.redirectUrl && (
              <a className="underline" href={result.redirectUrl}>
                Continue
              </a>
            )}
          </>
        )}
      </div>
    );
  }

  const overflowNotice = lifecycle?.overflowWaitlist ? (
    <div className="mb-4 rounded-wl border border-wl-input-border bg-wl-surface px-4 py-3 text-left text-sm text-wl-text">
      <p className="m-0 font-bold">{lifecycle.closedHeading || "Overflow waitlist open"}</p>
      {lifecycle.closedBody ? (
        <p className="mt-1 mb-0 text-xs text-wl-muted">{lifecycle.closedBody}</p>
      ) : null}
    </div>
  ) : null;

  const turnstileNode = turnstileOn ? (
    <TurnstileWidget siteKey={turnstileSiteKeyResolved} onToken={setTurnstileToken} />
  ) : null;

  if (staleLocalDraft)
    return (
      <LocalDraftRecovery
        draft={staleLocalDraft}
        onRestart={() => {
          clearLocal(waitListId);
          location.reload();
        }}
      />
    );

  const draftControls =
    kind === "FORM" && !preview && !compact && formConfig.enablePartialSubmissions ? (
      <DraftControls
        waitListId={waitListId}
        slug={slug}
        collectEmail={collectEmail}
        busy={busy}
        initialDraft={initialDraft}
        onSave={async (options) => {
          setBusy(true);
          try {
            await pendingSave.current;
            const saved = await requestResponse("partial", {
              waitListId,
              ...session(),
              ...options,
              step,
              email,
              phone,
              hiddenFields: hiddenFieldsMap,
              customFields: visibleCustomFields
                .filter((f) => f.type !== "statement")
                .map((f) => ({ id: f.id, value: answers[f.id] })),
              share: true,
            });
            if (saved.discarded) {
              clearLocal(waitListId);
              location.reload();
              return null;
            }
            if (!saved.token) throw new Error("Private links are unavailable for this form.");
            sessionRef.current.resumeToken = saved.token;
            try {
              localStorage.setItem("waitlyze:draft:" + waitListId + ":token", saved.token);
            } catch {
              /* Storage unavailable */
            }
            return saved;
          } finally {
            setBusy(false);
          }
        }}
      />
    ) : null;
  if (isStepFlow) {
    return (
      <div className="w-full">
        {trace}
        {overflowNotice}
        {correctionLink}
        <ConversationalForm
          pageHeading={pageHeading}
          preview={preview}
          onReach={reach}
          onActiveStep={setActiveStep}
          initialStep={step}
          resumed={!!initialDraft}
          onStepChange={setStep}
          key={resetKey + ":" + hydratedDraft}
          waitListId={waitListId}
          formConfig={formConfig}
          displayFields={displayFields}
          brand={brand}
          answers={answers}
          onAnswerChange={setAnswer}
          hiddenFieldsMap={hiddenFieldsMap}
          email={email}
          onEmailChange={setEmail}
          phone={phone}
          onPhoneChange={setPhone}
          marketingConsent={marketingConsent}
          onMarketingConsentChange={setMarketingConsent}
          turnstileNode={turnstileNode}
          turnstileRequired={turnstileOn}
          turnstileReady={Boolean(turnstileToken)}
          busy={busy}
          onSubmitFinal={() => void submitPayload(null)}
          PhoneFieldComponent={PhoneField}
          ConsentFieldComponent={ConsentField}
          embedStyle={embedStyle}
        />
        {draftControls}
      </div>
    );
  }

  const contact = (
    <div key="contact" className={compact ? "contents" : "grid gap-1"}>
      {" "}
      {collectEmail ? (
        <>
          <label
            className={cn("mb-2 block text-caption font-bold", compact && "sr-only")}
            htmlFor={emailId}
          >
            {formConfig.label}
            {!requireEmail && !compact ? " (optional)" : ""}
          </label>
          <div
            className={
              compact
                ? "flex min-w-0 flex-1 flex-row gap-2"
                : cn(
                    "flex gap-2 max-sm:flex-col",
                    formConfig.layout === "stacked" && "flex-col gap-3",
                  )
            }
          >
            <Input
              className={cn(control, compact && "h-11 min-h-11 px-3")}
              id={emailId}
              name="email"
              onBlur={() =>
                setEmailError(
                  email.trim() && !EMAIL_PATTERN.test(email.trim())
                    ? "Enter a valid email address."
                    : "",
                )
              }
              type="email"
              autoComplete="email"
              placeholder={formConfig.placeholder}
              required={requireEmail}
              aria-invalid={emailError ? true : undefined}
              aria-describedby={emailError ? `${emailId}-error` : undefined}
              value={email}
              onChange={(event) => {
                reach("email");
                setEmail(event.target.value);
                setEmailError("");
              }}
              onFocus={() => reach("email")}
              maxLength={320}
            />
            {visibleCustomFields.length === 0 || compact ? (
              <Button
                type="submit"
                variant="public-action"
                size="public-action"
                disabled={busy || (turnstileOn && !turnstileToken)}
              >
                {busy ? "Submitting…" : formConfig.buttonText}
              </Button>
            ) : null}
          </div>
          {emailError ? (
            <p
              id={`${emailId}-error`}
              role="alert"
              className="mt-2 mb-0 text-left text-sm font-medium text-red-600"
            >
              {emailError}
            </p>
          ) : null}
        </>
      ) : null}
      {collectPhone ? (
        <div onFocusCapture={() => reach("phone")} onClickCapture={() => reach("phone")}>
          <PhoneField
            idBase={emailId}
            formConfig={formConfig}
            phone={phone}
            onPhoneChange={(next) => {
              reach("phone");
              setPhone(next);
            }}
          />
        </div>
      ) : null}
    </div>
  );
  const position = contactIndex(displayFields, "classic", formConfig.contactBefore);
  return (
    <form
      noValidate
      onInputCapture={reach}
      onClickCapture={reach}
      className={cn("w-full text-wl-text", compact && "flex items-end gap-2")}
      style={embedStyle}
      onSubmit={(event) => {
        event.preventDefault();
        reach();
        void submitPayload(event.currentTarget);
      }}
    >
      {trace}
      {overflowNotice}
      {correctionLink}
      {compact || !displayFields.length ? contact : null}
      {!compact && visibleCustomFields.length > 0 ? (
        <div className="mt-4 grid gap-4">
          {displayFields
            .map((field) => (
              <div
                key={`${field.id}:${resetKey}`}
                onFocusCapture={() => reach(field.id)}
                onClickCapture={() => reach(field.id)}
              >
                <RichFieldInput
                  field={field}
                  value={answers[field.id]}
                  onChange={(val) => {
                    reach(field.id);
                    setAnswer(field.id, val);
                  }}
                  error={fieldError.id === field.id ? fieldError.message : undefined}
                  waitListId={waitListId}
                  preview={preview}
                  brand={brand}
                  controlClass={control}
                />
              </div>
            ))
            .toSpliced(position, 0, collectEmail || collectPhone ? contact : null)}
        </div>
      ) : null}

      {formConfig.requireConsent ? (
        <ConsentField
          formConfig={formConfig}
          checked={marketingConsent}
          onCheckedChange={setMarketingConsent}
        />
      ) : null}

      {turnstileNode}

      {!collectEmail || (!compact && visibleCustomFields.length > 0) ? (
        <div className="mt-4">
          <Button
            type="submit"
            variant="public-action"
            size="public-action"
            className="w-full sm:w-auto"
            disabled={busy || (turnstileOn && !turnstileToken)}
          >
            {busy ? "Submitting…" : formConfig.buttonText || "Submit"}
          </Button>
        </div>
      ) : null}
      {draftControls}
    </form>
  );
}
