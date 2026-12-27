"use client";

import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  evaluateFormLogic,
  makeFormSteps,
  sanitizeCustomFieldAnswers,
  validatePhoneNumber,
} from "@/lib/campaigns/form-rules.mjs";
import { focusField } from "@/lib/forms/focus-field.js";
import { cn } from "@/lib/utils";

import { RichFieldInput } from "./rich-field-inputs";

/**
 * Interactive Typeform-style conversational and multi-step form runtime with
 * live conditional branching, keyboard shortcuts, local draft persistence,
 * and partial submission sync.
 */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ConversationalForm({
  pageHeading = "",
  initialStep = 0,
  resumed = false,
  onStepChange,
  onActiveStep,
  onReach,
  waitListId,
  preview = false,
  formConfig,
  displayFields,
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

  const [started, setStarted] = useState(resumed || initialStep > 0 || !hasWelcome);
  const [stepIndex, setStepIndex] = useState(initialStep);
  const [stepError, setStepError] = useState("");
  const [stepErrorField, setStepErrorField] = useState("");
  const stepRef = useRef(null);
  const advanceTimerRef = useRef(null);
  const advanceStepIdRef = useRef(null);
  const [advancePending, setAdvancePending] = useState(false);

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
      makeFormSteps({
        customFields: displayFields ?? visibleFields,
        presentationMode: mode,
        contactBefore: formConfig.contactBefore,
        collectEmail,
        collectPhone,
        requireConsent: Boolean(formConfig.requireConsent),
      }),
    [
      displayFields,
      visibleFields,
      mode,
      collectEmail,
      collectPhone,
      formConfig.requireConsent,
      formConfig.contactBefore,
    ],
  );

  const safeIndex = Math.min(stepIndex, Math.max(steps.length - 1, 0));
  const currentStep = steps[safeIndex];
  const header = mode === "multistep" ? formConfig.stepHeaders?.[currentStep?.id] : null;
  const isLastStep = safeIndex >= steps.length - 1;
  const progressPct =
    steps.length > 0 ? Math.round(((safeIndex + (started ? 1 : 0)) / steps.length) * 100) : 100;

  useEffect(() => {
    onActiveStep?.(started ? currentStep?.id : null);
    onStepChange?.(safeIndex);
    if (started) stepRef.current?.focus({ preventScroll: true });
  }, [started, currentStep?.id, safeIndex, onStepChange, onActiveStep]);

  const validateCurrentStep = useCallback(() => {
    if (!currentStep) return true;
    if (formRef.current?.querySelector('input[type="file"][aria-busy="true"]')) {
      setStepErrorField("");
      setStepError("Wait for your files to finish uploading.");
      return false;
    }
    const { error, errorFieldId } = sanitizeCustomFieldAnswers(
      { customFields: currentStep.fields },
      currentStep.fields.map(({ id }) => ({ id, value: answers[id] })),
    );
    if (error) {
      setStepError(error);
      setStepErrorField(errorFieldId || "");
      focusField(errorFieldId);
      return false;
    }
    setStepErrorField("");
    if (currentStep.kind === "contact") {
      const emailValue = email.trim();
      if ((requireEmail && !emailValue) || (emailValue && !EMAIL_PATTERN.test(emailValue))) {
        setStepError(
          emailValue ? "Enter a valid email address." : "Please enter your email address.",
        );
        setStepErrorField("email");
        document.getElementById(emailId)?.focus();
        return false;
      }
      const phoneError = validatePhoneNumber(phone, formConfig);
      if (phoneError) {
        setStepError(phoneError);
        return false;
      }
      if (formConfig.requireConsent && !marketingConsent) {
        setStepError("Please accept the consent checkbox to continue.");
        return false;
      }
      if (isLastStep && turnstileRequired && !turnstileReady) {
        setStepError("Complete the security check to submit.");
        return false;
      }
    }
    setStepError("");
    return true;
  }, [
    currentStep,
    isLastStep,
    answers,
    requireEmail,
    email,
    emailId,
    formConfig,
    phone,
    marketingConsent,
    turnstileRequired,
    turnstileReady,
  ]);

  const cancelAutoAdvance = useCallback(() => {
    setAdvancePending(false);
    if (advanceTimerRef.current !== null) {
      clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => cancelAutoAdvance(), [safeIndex, cancelAutoAdvance]);

  const scheduleAutoAdvance = useCallback(() => {
    if (mode !== "conversational" || formConfig.autoAdvance !== true || isLastStep || busy) {
      return;
    }
    cancelAutoAdvance();
    advanceStepIdRef.current = currentStep?.id;
    setAdvancePending(true);
  }, [mode, formConfig.autoAdvance, isLastStep, busy, cancelAutoAdvance, currentStep?.id]);

  useEffect(() => {
    if (!advancePending || busy || isLastStep || formConfig.autoAdvance !== true) return;
    const delay =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
        ? 80
        : 240;
    advanceTimerRef.current = setTimeout(() => {
      advanceTimerRef.current = null;
      setAdvancePending(false);
      if (advanceStepIdRef.current !== currentStep?.id) return;
      if (validateCurrentStep()) setStepIndex((idx) => Math.min(idx + 1, steps.length - 1));
    }, delay);
    return () => clearTimeout(advanceTimerRef.current);
  }, [
    advancePending,
    busy,
    isLastStep,
    formConfig.autoAdvance,
    steps.length,
    validateCurrentStep,
    currentStep?.id,
  ]);

  const goNext = useCallback(() => {
    if (busy) return;
    cancelAutoAdvance();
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
  }, [
    busy,
    cancelAutoAdvance,
    started,
    validateCurrentStep,
    isLastStep,
    onSubmitFinal,
    steps.length,
  ]);

  const goBack = useCallback(() => {
    if (busy) return;
    cancelAutoAdvance();
    setStepError("");
    if (safeIndex === 0 && hasWelcome) {
      setStarted(false);
      return;
    }
    setStepIndex((idx) => Math.max(0, idx - 1));
  }, [busy, cancelAutoAdvance, safeIndex, hasWelcome]);

  const handleFieldChange = (field, nextValue, preserveAdvance = false) => {
    if (!preserveAdvance) cancelAutoAdvance();
    onReach?.(field.id);
    onAnswerChange(field.id, nextValue);
    setStepError("");
    setStepErrorField("");
  };

  function handleKeyDown(event) {
    if (busy || event.defaultPrevented || event.isComposing || event.altKey) return;
    const target = event.target;
    if (target.closest("a,select,[role=combobox],[contenteditable=true]")) return;
    if (event.key === "Enter") {
      if (target.tagName === "TEXTAREA" && !(event.metaKey || event.ctrlKey)) return;
      if (!event.shiftKey && target.closest("button,input[type=file]")) return;
      event.preventDefault();
      if (!event.repeat) {
        if (event.shiftKey) goBack();
        else goNext();
      }
      return;
    }
    if (
      target.matches("input,textarea") ||
      event.metaKey ||
      event.ctrlKey ||
      mode !== "conversational"
    )
      return;
    const field = currentStep?.fields[0];
    if (!field || !/^[0-9a-i]$/i.test(event.key)) return;
    if (field.type === "nps" && /^[0-9]$/.test(event.key)) {
      event.preventDefault();
      handleFieldChange(field, Number(event.key), true);
      scheduleAutoAdvance();
      return;
    }
    if (field.type === "scale" && /^[0-9]$/.test(event.key)) {
      const min = Number.isInteger(field.min) ? field.min : 1;
      const max = Number.isInteger(field.max) ? field.max : 5;
      const num = Number(event.key);
      if (num >= min && num <= max) {
        event.preventDefault();
        handleFieldChange(field, num, true);
        scheduleAutoAdvance();
      }
      return;
    }
    if (event.key === "0") return;
    const index = "abcdefghi".indexOf(event.key.toLowerCase());
    const number = index < 0 ? Number(event.key) : index + 1;
    if (field.type === "select" && field.options?.[number - 1] !== undefined) {
      event.preventDefault();
      if (!field.fullKeys?.includes(field.optionKeys?.[number - 1])) {
        handleFieldChange(field, field.options[number - 1], true);
        scheduleAutoAdvance();
      }
    } else if (
      field.type === "multiselect" &&
      (field.options?.length || 0) <= 8 &&
      field.options?.[number - 1] !== undefined
    ) {
      event.preventDefault();
      stepRef.current?.querySelectorAll("[data-preset-option]")[number - 1]?.click();
    } else if (field.type === "rating" && index < 0 && number <= (field.max || 5)) {
      event.preventDefault();
      handleFieldChange(field, number, true);
      scheduleAutoAdvance();
    }
  }

  const formRef = useRef(null);
  useEffect(() => {
    const form = formRef.current;
    form?.addEventListener("keydown", handleKeyDown);
    return () => form?.removeEventListener("keydown", handleKeyDown);
  });

  if (!started) {
    return (
      <div
        className="grid w-full gap-5 rounded-wl bg-wl-surface p-6 text-left md:p-10"
        style={embedStyle}
      >
        {formConfig.welcomeTitle &&
        formConfig.welcomeTitle.trim().toLowerCase() !== pageHeading.trim().toLowerCase() ? (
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
        </div>
      </div>
    );
  }

  return (
    <form
      noValidate
      onInputCapture={onReach}
      onClickCapture={onReach}
      onSubmitCapture={onReach}
      onSubmit={(event) => {
        event.preventDefault();
        goNext();
      }}
      ref={formRef}
      className="grid w-full min-w-0 gap-5 rounded-wl bg-wl-surface p-4 text-left text-wl-text sm:p-6 md:p-8"
      style={embedStyle}
    >
      {formConfig.showProgressBar !== false && steps.length > 1 ? (
        <div className="grid gap-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-wl-muted">
            <span>
              {mode === "conversational" && currentStep.kind === "field" ? "Question" : "Step"}{" "}
              {safeIndex + 1} of {steps.length}
            </span>
            <span>{progressPct}%</span>
          </div>
          <div
            role="progressbar"
            aria-label="Form progress"
            aria-valuenow={progressPct}
            className="h-1.5 w-full overflow-hidden rounded-full bg-wl-button/10"
          >
            <div
              className="h-full w-(--bar-w) rounded-full bg-wl-button motion-safe:transition-[width] motion-safe:duration-300"
              style={{ "--bar-w": `${progressPct}%` }}
            />
          </div>
        </div>
      ) : null}

      <div
        key={currentStep.id}
        ref={stepRef}
        tabIndex={-1}
        role="group"
        aria-label={`Step ${safeIndex + 1} of ${steps.length}. ${currentStep.fields[0]?.label || "Contact details"}`}
        className="grid min-w-0 gap-4 wrap-anywhere outline-none motion-safe:animate-in motion-safe:duration-200 motion-safe:fade-in motion-safe:slide-in-from-bottom-1"
      >
        {header?.title && <h2 className="text-xl font-bold">{header.title}</h2>}
        {header?.description && (
          <p className="whitespace-pre-line text-wl-muted">{header.description}</p>
        )}
        {currentStep?.fields.map((field) => (
          <div
            key={field.id}
            onFocusCapture={() => onReach?.(field.id)}
            onClickCapture={() => onReach?.(field.id)}
          >
            <RichFieldInput
              field={field}
              value={answers[field.id]}
              onChange={(val) => handleFieldChange(field, val)}
              onCommit={
                mode === "conversational" && formConfig.autoAdvance === true && !isLastStep
                  ? scheduleAutoAdvance
                  : undefined
              }
              waitListId={waitListId}
              preview={preview}
              brand={brand}
              choiceVariant="cards"
              showShortcuts={mode === "conversational"}
              error={stepErrorField === field.id ? stepError : undefined}
            />
          </div>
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
                  onBlur={() => {
                    if (email.trim() && !EMAIL_PATTERN.test(email.trim())) {
                      setStepErrorField("email");
                      setStepError("Enter a valid email address.");
                    }
                  }}
                  autoComplete="email"
                  aria-invalid={stepErrorField === "email" ? true : undefined}
                  aria-describedby={stepErrorField === "email" ? `${emailId}-error` : undefined}
                  required={requireEmail}
                  placeholder={formConfig.placeholder || "you@company.com"}
                  value={email}
                  onChange={(event) => {
                    onReach?.("email");
                    onEmailChange(event.target.value);
                    setStepError("");
                    setStepErrorField(null);
                  }}
                  onFocus={() => onReach?.("email")}
                  className={cn(
                    "h-12 min-h-12 w-full rounded-wl border border-wl-input-border bg-wl-input px-4 text-base text-wl-input-text placeholder:text-wl-muted",
                  )}
                />
                {stepErrorField === "email" && stepError ? (
                  <p
                    id={`${emailId}-error`}
                    role="alert"
                    className="m-0 text-sm font-medium text-red-600"
                  >
                    {stepError}
                  </p>
                ) : null}
              </div>
            ) : null}

            {collectPhone && PhoneFieldComponent ? (
              <div
                onFocusCapture={() => onReach?.("phone")}
                onClickCapture={() => onReach?.("phone")}
              >
                <PhoneFieldComponent
                  idBase={emailId}
                  formConfig={formConfig}
                  phone={phone}
                  onPhoneChange={(next) => {
                    onReach?.("phone");
                    onPhoneChange(next);
                  }}
                />
              </div>
            ) : null}

            {formConfig.requireConsent && ConsentFieldComponent ? (
              <ConsentFieldComponent
                formConfig={formConfig}
                checked={marketingConsent}
                onCheckedChange={onMarketingConsentChange}
              />
            ) : null}
          </div>
        ) : null}
      </div>

      {isLastStep ? turnstileNode : null}
      {stepError && !stepErrorField ? (
        <p className="m-0 text-sm font-medium text-red-600" role="alert">
          {stepError}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div>
          {(safeIndex > 0 || hasWelcome) && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="min-h-11 text-wl-text"
              disabled={busy}
              onClick={goBack}
            >
              <HugeiconsIcon icon={ArrowLeft01Icon} size={15} aria-hidden="true" />
              Back
            </Button>
          )}
        </div>
        <div className="flex items-center gap-3">
          {!isLastStep && <span className="hidden text-xs text-wl-muted sm:inline">Enter ↵</span>}
          <Button
            type="submit"
            variant="public-action"
            size="public-action"
            disabled={busy || (isLastStep && turnstileRequired && !turnstileReady)}
          >
            {busy ? "Submitting…" : isLastStep ? formConfig.buttonText || "Submit" : "Continue"}
            {!isLastStep ? (
              <HugeiconsIcon icon={ArrowRight01Icon} size={15} aria-hidden="true" />
            ) : null}
          </Button>
        </div>
      </div>
    </form>
  );
}
