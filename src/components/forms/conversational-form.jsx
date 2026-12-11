"use client";

import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { evaluateFormLogic } from "@/lib/campaigns/form-rules.mjs";
import { cn } from "@/lib/utils";

import { RichFieldInput } from "./rich-field-inputs";

function isAnswerPresent(field, value) {
  if (field.type === "statement" || field.type === "hidden") return true;
  if (field.type === "checkbox" || field.type === "consent") return value === true;
  if (field.type === "multiselect") return Array.isArray(value) && value.length > 0;
  if (field.type === "rating") return typeof value === "number" && value >= 1;
  if (field.type === "nps") return value !== "" && value != null && Number.isFinite(Number(value));
  if (field.type === "file") return Boolean(value && typeof value === "object" && value.key);
  return typeof value === "string"
    ? value.trim().length > 0
    : value != null && String(value).trim().length > 0;
}

function makeSteps({ customFields, presentationMode, collectEmail, collectPhone, requireConsent }) {
  const steps = [];

  if (presentationMode === "conversational") {
    for (const field of customFields) {
      steps.push({ id: `q-${field.id}`, kind: "field", fields: [field] });
    }
    if (collectEmail || collectPhone || requireConsent || steps.length === 0) {
      steps.push({ id: "contact", kind: "contact", fields: [] });
    }
    return steps;
  }

  // Multi-step mode: group by field.step (1..30)
  const grouped = new Map();
  for (const field of customFields) {
    const stepNum = Number.isInteger(field.step) && field.step >= 1 ? field.step : 1;
    const list = grouped.get(stepNum) || [];
    list.push(field);
    grouped.set(stepNum, list);
  }
  const sortedKeys = Array.from(grouped.keys()).sort((a, b) => a - b);
  for (const key of sortedKeys) {
    steps.push({ id: `step-${key}`, kind: "group", fields: grouped.get(key) });
  }
  if (collectEmail || collectPhone || requireConsent || steps.length === 0) {
    steps.push({ id: "contact", kind: "contact", fields: [] });
  }
  return steps;
}

/**
 * Interactive Typeform-style conversational and multi-step form runtime with
 * live conditional branching, keyboard shortcuts, local draft persistence,
 * and partial submission sync.
 */
export function ConversationalForm({
  waitListId,
  formConfig,
  brand,
  answers,
  onAnswerChange,
  hiddenFieldsMap,
  email,
  onEmailChange,
  phone,
  onPhoneChange,
  marketingConsent,
  onMarketingConsentChange,
  turnstileNode,
  turnstileRequired,
  turnstileReady,
  busy,
  onSubmitFinal,
  PhoneFieldComponent,
  ConsentFieldComponent,
  embedStyle,
}) {
  const emailId = useId();
  const mode = formConfig.presentationMode === "conversational" ? "conversational" : "multistep";
  const collectEmail =
    formConfig.submissionPolicy !== "anonymous" && formConfig.collectEmail !== false;
  const requireEmail = collectEmail && formConfig.requireEmail !== false;
  const collectPhone = formConfig.collectPhone === true || formConfig.requirePhone === true;
  const hasWelcome = Boolean(formConfig.welcomeTitle || formConfig.welcomeBody);

  const [started, setStarted] = useState(!hasWelcome);
  const [stepIndex, setStepIndex] = useState(0);
  const [stepError, setStepError] = useState("");
  const autoAdvanceTimerRef = useRef(null);

  const rawCustomFields = useMemo(
    () => (Array.isArray(formConfig.customFields) ? formConfig.customFields : []),
    [formConfig.customFields],
  );

  const logic = useMemo(
    () => evaluateFormLogic(formConfig, answers, hiddenFieldsMap),
    [formConfig, answers, hiddenFieldsMap],
  );

  const visibleFields = useMemo(
    () =>
      rawCustomFields.filter(
        (field) => field.type !== "hidden" && !logic.hiddenFieldIds.has(field.id),
      ),
    [rawCustomFields, logic.hiddenFieldIds],
  );

  const steps = useMemo(
    () =>
      makeSteps({
        customFields: visibleFields,
        presentationMode: mode,
        collectEmail,
        collectPhone,
        requireConsent: Boolean(formConfig.requireConsent),
      }),
    [visibleFields, mode, collectEmail, collectPhone, formConfig.requireConsent],
  );

  const safeIndex = Math.min(stepIndex, Math.max(steps.length - 1, 0));
  const currentStep = steps[safeIndex];
  const isLastStep = safeIndex >= steps.length - 1;
  const progressPct =
    steps.length > 0 ? Math.round(((safeIndex + (started ? 1 : 0)) / steps.length) * 100) : 100;

  // Persist local draft & send debounced partial submission if enabled
  useEffect(() => {
    if (!started || typeof window === "undefined") return undefined;
    const draftKey = `waitlyze:draft:${waitListId}`;
    let resumeToken = localStorage.getItem(`${draftKey}:token`);
    if (!resumeToken || resumeToken.length < 16) {
      resumeToken = crypto.randomUUID();
      localStorage.setItem(`${draftKey}:token`, resumeToken);
    }
    try {
      localStorage.setItem(
        draftKey,
        JSON.stringify({ answers, email, phone, marketingConsent, updatedAt: Date.now() }),
      );
    } catch {
      // Ignore storage quota errors
    }
    if (!formConfig.enablePartialSubmissions) return undefined;

    const timer = setTimeout(() => {
      let hypeSession = localStorage.getItem("hypeSession");
      if (!hypeSession) {
        hypeSession = crypto.randomUUID();
        localStorage.setItem("hypeSession", hypeSession);
      }
      const serialized = visibleFields.map((field) => ({ id: field.id, value: answers[field.id] }));
      if (serialized.length === 0 && !email) return;
      fetch("/api/v1/sign_up/partial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          waitListId,
          hypeSession,
          resumeToken,
          email: email || "",
          customFields: serialized,
          hiddenFields: hiddenFieldsMap,
        }),
      }).catch(() => {});
    }, 1200);

    return () => clearTimeout(timer);
  }, [
    answers,
    email,
    phone,
    marketingConsent,
    started,
    waitListId,
    formConfig.enablePartialSubmissions,
    visibleFields,
    hiddenFieldsMap,
  ]);

  useEffect(() => {
    return () => {
      if (autoAdvanceTimerRef.current) clearTimeout(autoAdvanceTimerRef.current);
    };
  }, []);

  const validateCurrentStep = useCallback(() => {
    if (!currentStep) return true;
    for (const field of currentStep.fields) {
      if (field.required && !isAnswerPresent(field, answers[field.id])) {
        setStepError(`Please complete “${field.label}”.`);
        return false;
      }
    }
    if (currentStep.kind === "contact") {
      if (requireEmail && !email.trim()) {
        setStepError("Please enter your email address.");
        return false;
      }
      if (formConfig.requirePhone && !phone.trim()) {
        setStepError("Please enter your phone number.");
        return false;
      }
      if (formConfig.requireConsent && !marketingConsent) {
        setStepError("Please accept the consent checkbox to continue.");
        return false;
      }
      if (turnstileRequired && !turnstileReady) {
        setStepError("Complete the security check to submit.");
        return false;
      }
    }
    setStepError("");
    return true;
  }, [
    currentStep,
    answers,
    requireEmail,
    email,
    formConfig.requirePhone,
    phone,
    formConfig.requireConsent,
    marketingConsent,
    turnstileRequired,
    turnstileReady,
  ]);

  const goNext = useCallback(() => {
    if (busy) return;
    if (!started) {
      setStarted(true);
      setStepError("");
      return;
    }
    if (!validateCurrentStep()) return;
    if (isLastStep) {
      onSubmitFinal();
      return;
    }
    setStepIndex((idx) => Math.min(idx + 1, steps.length - 1));
  }, [busy, started, validateCurrentStep, isLastStep, onSubmitFinal, steps.length]);

  const goBack = useCallback(() => {
    if (busy) return;
    setStepError("");
    if (safeIndex === 0 && hasWelcome) {
      setStarted(false);
      return;
    }
    setStepIndex((idx) => Math.max(0, idx - 1));
  }, [busy, safeIndex, hasWelcome]);

  const handleFieldChange = (field, nextValue) => {
    onAnswerChange(field.id, nextValue);
    setStepError("");
    if (
      mode === "conversational" &&
      !isLastStep &&
      (field.type === "select" || field.type === "rating" || field.type === "nps")
    ) {
      if (autoAdvanceTimerRef.current) clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = setTimeout(() => {
        setStepIndex((idx) => Math.min(idx + 1, steps.length - 1));
      }, 180);
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const onKeyDown = (event) => {
      const target = event.target;
      const isTextArea = target?.tagName === "TEXTAREA";
      const isTyping = target?.tagName === "INPUT" || isTextArea || target?.tagName === "SELECT";

      if (event.key === "Enter") {
        if (isTextArea && !(event.metaKey || event.ctrlKey)) return;
        event.preventDefault();
        goNext();
        return;
      }

      if (
        !isTyping &&
        started &&
        mode === "conversational" &&
        currentStep?.kind === "field" &&
        currentStep.fields.length === 1 &&
        /^[1-9]$/.test(event.key)
      ) {
        const num = Number.parseInt(event.key, 10);
        const f = currentStep.fields[0];
        if (f.type === "select" && Array.isArray(f.options) && f.options[num - 1] !== undefined) {
          event.preventDefault();
          handleFieldChange(f, f.options[num - 1]);
        } else if (f.type === "rating" && num <= (f.max || 5)) {
          event.preventDefault();
          handleFieldChange(f, num);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  if (!started) {
    return (
      <div
        className="grid w-full gap-5 rounded-wl bg-wl-surface p-6 text-left md:p-10"
        style={embedStyle}
      >
        {formConfig.welcomeTitle ? (
          <h2 className="m-0 font-wl-heading text-2xl font-bold text-wl-text">
            {formConfig.welcomeTitle}
          </h2>
        ) : null}
        {formConfig.welcomeBody ? (
          <p className="m-0 text-base leading-relaxed text-wl-muted">{formConfig.welcomeBody}</p>
        ) : null}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button type="button" variant="public-action" size="public-action" onClick={goNext}>
            {formConfig.welcomeButtonText || "Start"}
            <HugeiconsIcon icon={ArrowRight01Icon} size={16} aria-hidden="true" />
          </Button>
          <span className="text-xs text-wl-muted">Press Enter ↵</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className="grid w-full gap-5 rounded-wl bg-wl-surface p-6 text-left text-wl-text md:p-8"
      style={embedStyle}
    >
      {formConfig.showProgressBar !== false && steps.length > 1 ? (
        <div className="grid gap-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-wl-muted">
            <span>
              Step {safeIndex + 1} of {steps.length}
            </span>
            <span>{progressPct}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-wl-input-border">
            <div
              className="h-full w-(--bar-w) rounded-full bg-wl-button transition-all duration-300"
              style={{ "--bar-w": `${progressPct}%` }}
            />
          </div>
        </div>
      ) : null}

      <div className="grid gap-4">
        {currentStep?.fields.map((field, index) => (
          <RichFieldInput
            key={field.id}
            field={field}
            value={answers[field.id]}
            onChange={(val) => handleFieldChange(field, val)}
            waitListId={waitListId}
            brand={brand}
            choiceVariant="cards"
            autoFocus={index === 0 && ["text", "number", "url", "phone"].includes(field.type)}
            showShortcuts={mode === "conversational"}
          />
        ))}

        {currentStep?.kind === "contact" ? (
          <div className="grid gap-4">
            {collectEmail ? (
              <div className="grid gap-1.5">
                <label htmlFor={emailId} className="block text-sm font-bold text-wl-text">
                  {formConfig.label || "Email"}
                  {requireEmail ? " *" : " (optional)"}
                </label>
                <Input
                  id={emailId}
                  type="email"
                  autoComplete="email"
                  autoFocus={currentStep.fields.length === 0}
                  required={requireEmail}
                  placeholder={formConfig.placeholder || "you@company.com"}
                  value={email}
                  onChange={(event) => {
                    onEmailChange(event.target.value);
                    setStepError("");
                  }}
                  className={cn(
                    "h-12 min-h-12 w-full rounded-wl border border-wl-input-border bg-wl-input px-4 text-base text-wl-input-text placeholder:text-wl-muted",
                  )}
                />
              </div>
            ) : null}

            {collectPhone && PhoneFieldComponent ? (
              <PhoneFieldComponent
                idBase={emailId}
                formConfig={formConfig}
                phone={phone}
                onPhoneChange={onPhoneChange}
              />
            ) : null}

            {formConfig.requireConsent && ConsentFieldComponent ? (
              <ConsentFieldComponent
                formConfig={formConfig}
                checked={marketingConsent}
                onCheckedChange={onMarketingConsentChange}
              />
            ) : null}

            {turnstileNode}
          </div>
        ) : null}
      </div>

      {stepError ? (
        <p className="m-0 text-sm font-medium text-red-600" role="alert">
          {stepError}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div>
          {(safeIndex > 0 || hasWelcome) && (
            <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={goBack}>
              <HugeiconsIcon icon={ArrowLeft01Icon} size={15} aria-hidden="true" />
              Back
            </Button>
          )}
        </div>
        <div className="flex items-center gap-3">
          {!isLastStep && <span className="hidden text-xs text-wl-muted sm:inline">Enter ↵</span>}
          <Button
            type="button"
            variant="public-action"
            size="public-action"
            disabled={busy || (isLastStep && turnstileRequired && !turnstileReady)}
            onClick={goNext}
          >
            {busy ? "Submitting…" : isLastStep ? formConfig.buttonText || "Submit" : "Continue"}
            {!isLastStep ? (
              <HugeiconsIcon icon={ArrowRight01Icon} size={15} aria-hidden="true" />
            ) : null}
          </Button>
        </div>
      </div>
    </div>
  );
}
