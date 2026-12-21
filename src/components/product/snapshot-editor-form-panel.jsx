import {
  Add01Icon,
  ArrowDown01Icon,
  ArrowUp01Icon,
  Delete02Icon,
  Copy01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { CountryMultiSelect } from "@/components/reui/country-multi-select";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { Disclosure as DisclosurePanel } from "@/components/ui/disclosure";
import { ruleConditions } from "@/lib/campaigns/logic-review.mjs";
import { portableForm } from "@/lib/forms/portable.mjs";

import { AnswerPicker } from "./forms/answer-picker";
import { CalculationsEditor } from "./forms/calculations-editor";
import { EndingsEditor } from "./forms/endings-editor";
import { FieldSettings, defaultGroup } from "./forms/field-settings";
import { LifecycleEditor } from "./forms/lifecycle-editor";
import { LogicRulesEditor } from "./forms/logic-rules-editor";
import { EditableText } from "./forms/question-studio";
import { Field, ListField, SelectField, Toggle } from "./snapshot-editor-fields";

const PRESENTATION_MODES = [
  { id: "landing", label: "Landing page + inline form" },
  { id: "classic", label: "Classic single-page form" },
  { id: "multistep", label: "Multi-step" },
  { id: "conversational", label: "Conversational" },
];

const SUBMISSION_POLICIES = [
  { id: "unique_email", label: "One response per email" },
  { id: "allow_multiple", label: "Allow repeat email responses" },
  { id: "anonymous", label: "Anonymous (no email required)" },
];

export const FIELD_TYPES = [
  { id: "text", label: "Short text" },
  { id: "textarea", label: "Long text" },
  { id: "number", label: "Number" },
  { id: "select", label: "Dropdown choice" },
  { id: "multiselect", label: "Checkboxes (multiple choices)" },
  { id: "matrix", label: "Matrix / Likert grid" },
  { id: "checkbox", label: "Checkbox" },
  { id: "consent", label: "Legal consent checkbox" },
  { id: "rating", label: "Star rating" },
  { id: "scale", label: "Opinion scale" },
  { id: "nps", label: "NPS scale (0–10)" },
  { id: "ranking", label: "Ranking" },
  { id: "date", label: "Date" },
  { id: "time", label: "Time" },
  { id: "daterange", label: "Date range" },
  { id: "address", label: "Address" },
  { id: "group", label: "Repeating group" },
  { id: "url", label: "Website URL" },
  { id: "email", label: "Additional email address" },
  { id: "phone", label: "Phone number" },
  { id: "file", label: "File upload" },
  { id: "hidden", label: "Hidden URL param" },
  { id: "statement", label: "Statement card (read-only)" },
];

export function makeFieldId(prefix = "field") {
  return `${prefix}-${crypto.randomUUID().slice(0, 8).toLowerCase()}`;
}

function makeHiddenId() {
  return `hid-${crypto.randomUUID().slice(0, 8).toLowerCase()}`;
}

function swapItems(items, fromIndex, toIndex) {
  if (toIndex < 0 || toIndex >= items.length) return items;
  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

function sanitizeConsentUrl(value) {
  const trimmed = String(value || "").trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function Disclosure({ title, count, defaultOpen = false, children }) {
  return (
    <DisclosurePanel
      defaultOpen={defaultOpen}
      variant="panel"

      title={
        <>
          {title}
          {typeof count === "number" && count > 0 && (
            <span className="ml-2 text-product-text-secondary">{count}</span>
          )}
        </>
      }
    >
      <div className="mt-1 grid gap-3 border-t border-product-border-subtle pt-3 pb-2">
        {children}
      </div>
    </DisclosurePanel>
  );
}

/**
 * Form builder inspector panel supporting waitlists, classic, multi-step, and conversational forms.
 */
export function FormPanel({
  projectId,
  form,
  update,
  kind = "WAITLIST",
  canPartialSubmissions = false,
  privateUploadsAvailable = false,
  maxUploadMb = 10,
  focusId,
  settingsOnly = false,
  onSelect,
}) {
  const customFields = Array.isArray(form.customFields) ? form.customFields : [];
  const hiddenFields = Array.isArray(form.hiddenFields) ? form.hiddenFields : [];
  const logicRules = Array.isArray(form.logicRules) ? form.logicRules : [];
  const endingScreens = Array.isArray(form.endingScreens) ? form.endingScreens : [];
  const presentationMode = form.presentationMode || "classic";
  const submissionPolicy = form.submissionPolicy || "unique_email";
  const collectEmail = submissionPolicy !== "anonymous" && form.collectEmail !== false;
  const isStepFlow = presentationMode === "conversational" || presentationMode === "multistep";

  const updateField = (id, patch) =>
    update({
      customFields: customFields.map((field) => (field.id === id ? { ...field, ...patch } : field)),
    });

  const handlePolicyChange = (nextPolicy) => {
    if (nextPolicy === "anonymous") {
      update({
        submissionPolicy: nextPolicy,
        collectEmail: false,
        requireEmail: false,
        doubleOptIn: false,
        verification: false,
        sendRespondentReceipt: false,
      });
      return;
    }
    update({
      submissionPolicy: nextPolicy,
      collectEmail: true,
    });
  };

  return (
    <div className="grid gap-4">
      {!focusId && (
        <>
          <div className="grid gap-3">
            {(kind === "FORM" || isStepFlow || submissionPolicy !== "unique_email") && (
              <>
                {" "}
                <SelectField
                  label="Layout style"
                  value={presentationMode}
                  options={
                    kind === "FORM"
                      ? PRESENTATION_MODES.filter((mode) => mode.id !== "landing")
                      : PRESENTATION_MODES
                  }
                  onChange={(nextMode) => update({ presentationMode: nextMode })}
                />
                <SelectField
                  label="Who can respond"
                  value={submissionPolicy}
                  options={SUBMISSION_POLICIES}
                  onChange={handlePolicyChange}
                />
              </>
            )}

            {isStepFlow && (
              <Toggle
                label="Show progress bar"
                checked={form.showProgressBar !== false}
                onChange={(showProgressBar) => update({ showProgressBar })}
              />
            )}

            {presentationMode === "conversational" && (
              <Toggle
                label="Auto-advance on single choice"
                checked={form.autoAdvance === true}
                hint="Moves to the next question right after a respondent picks a choice, rating, scale, or NPS score."
                onChange={(autoAdvance) => update({ autoAdvance })}
              />
            )}

            {kind === "FORM" && (
              <Toggle
                label={
                  canPartialSubmissions
                    ? "Save unfinished responses"
                    : "Save unfinished responses (Pro)"
                }
                checked={Boolean(form.enablePartialSubmissions)}
                disabled={!canPartialSubmissions}
                hint="All plans restore answers in the same browser for seven days. Pro also saves drafts to Responses and supports private resume links."
                onChange={(enablePartialSubmissions) => update({ enablePartialSubmissions })}
              />
            )}

            {kind === "FORM" && collectEmail && (
              <Toggle
                label="Send respondent email receipt"
                checked={Boolean(form.sendRespondentReceipt)}
                onChange={(sendRespondentReceipt) => update({ sendRespondentReceipt })}
              />
            )}
          </div>
          {isStepFlow && (
            <Disclosure title="Welcome screen" defaultOpen={Boolean(form.welcomeTitle)}>
              <Field
                label="Welcome heading (optional)"
                value={form.welcomeTitle ?? ""}
                maxLength={140}
                placeholder="Tell us about your team"
                onChange={(welcomeTitle) => update({ welcomeTitle })}
              />
              <Field
                label="Welcome intro text"
                value={form.welcomeBody ?? ""}
                multiline
                maxLength={500}
                placeholder="Takes under 90 seconds."
                onChange={(welcomeBody) => update({ welcomeBody })}
              />
              <Field
                label="Start button label"
                value={form.welcomeButtonText ?? "Start"}
                maxLength={40}
                onChange={(welcomeButtonText) => update({ welcomeButtonText })}
              />
            </Disclosure>
          )}
          {collectEmail && kind !== "FORM" && (
            <div className="grid gap-3 border-t border-product-border-subtle pt-4">
              <Field
                label="Email field label"
                value={form.label}
                onChange={(label) => update({ label })}
              />
              <Field
                label="Email placeholder"
                value={form.placeholder}
                onChange={(placeholder) => update({ placeholder })}
              />
              <Field
                label="Submit button"
                value={form.buttonText}
                onChange={(buttonText) => update({ buttonText })}
              />
              {!isStepFlow && (
                <SelectField
                  label="Layout"
                  value={form.layout}
                  options={[
                    { id: "inline", label: "Inline" },
                    { id: "stacked", label: "Stacked" },
                  ]}
                  onChange={(layout) => update({ layout })}
                />
              )}
            </div>
          )}
          {(!collectEmail || kind === "FORM") && (
            <div className="grid gap-3 border-t border-product-border-subtle pt-4">
              <Field
                label="Submit button"
                value={form.buttonText}
                onChange={(buttonText) => update({ buttonText })}
              />
            </div>
          )}
        </>
      )}{" "}
      {!settingsOnly && (
        <div className="grid min-w-0 gap-4">
          {!focusId && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="block text-micro font-semibold tracking-widest text-product-text-secondary uppercase">
                Questions ({customFields.length}/60)
              </span>
              {customFields.length < 60 && (
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  onClick={() =>
                    update({
                      customFields: [
                        ...customFields,
                        {
                          id: makeFieldId("q"),
                          label: "New question",
                          description: "",
                          type: "text",
                          required: false,
                          placeholder: "",
                          options: [],
                          step:
                            presentationMode === "multistep" ? customFields.at(-1)?.step || 1 : 1,
                          allowedMimeTypes: [],
                          maxFileSizeMb: Math.min(10, maxUploadMb),
                          paramName: "",
                          consentUrl: "",
                          consentLinkLabel: "",
                        },
                      ],
                    })
                  }
                >
                  <HugeiconsIcon icon={Add01Icon} size={14} aria-hidden="true" />
                  Add field
                </Button>
              )}
            </div>
          )}

          {customFields.map((field, index) => {
            if (focusId && focusId !== field.id) return null;

            const isStatic = field.type === "statement" || field.type === "hidden";
            const supportsPlaceholder = [
              "text",
              "textarea",
              "number",
              "select",
              "url",
              "phone",
              "date",
            ].includes(field.type);

            return (
              <div
                className="grid min-w-0 gap-4 rounded-xl border border-product-border-subtle bg-product-bg-surface p-3 sm:p-4"
                key={field.id}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="min-w-0 truncate text-micro font-semibold text-product-text-secondary"
                    title={field.id}
                  >
                    Q{index + 1}
                    {presentationMode === "multistep" && field.type !== "hidden"
                      ? ` · Step ${field.step || 1}`
                      : ""}
                  </span>
                  <div className="flex flex-wrap items-center gap-1">
                    {!isStatic && (
                      <Toggle
                        label="Required"
                        checked={field.required === true}
                        onChange={(required) => updateField(field.id, { required })}
                      />
                    )}
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`Duplicate ${field.label || "question"}`}
                      title="Duplicate question"
                      disabled={customFields.length >= 60}
                      onClick={() => {
                        const id = makeFieldId("q");
                        update({
                          customFields: customFields.toSpliced(index + 1, 0, {
                            ...field,
                            id,
                            paramName: "",
                            label: field.label.slice(0, 133) + " (copy)",
                          }),
                        });
                        onSelect?.(id);
                      }}
                    >
                      <HugeiconsIcon icon={Copy01Icon} size={14} aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      type="button"
                      disabled={index === 0}
                      aria-label={`Move ${field.label || `question ${index + 1}`} up`}
                      onClick={() =>
                        update({ customFields: swapItems(customFields, index, index - 1) })
                      }
                    >
                      <HugeiconsIcon icon={ArrowUp01Icon} size={14} aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      type="button"
                      disabled={index === customFields.length - 1}
                      aria-label={`Move ${field.label || `question ${index + 1}`} down`}
                      onClick={() =>
                        update({ customFields: swapItems(customFields, index, index + 1) })
                      }
                    >
                      <HugeiconsIcon icon={ArrowDown01Icon} size={14} aria-hidden="true" />
                    </Button>
                    <ConfirmAction
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remove ${field.label || `field ${index + 1}`}`}
                      when={logicRules.some(
                        (rule) =>
                          rule.targetId === field.id ||
                          ruleConditions(rule).some((c) => c.fieldId === field.id),
                      )}
                      title="Remove this question?"
                      description="Some rules use this question. Review those rules before publishing."
                      confirmLabel="Remove question"
                      onConfirm={() =>
                        update({
                          customFields: customFields.filter((entry) => entry.id !== field.id),
                        })
                      }
                    >
                      <HugeiconsIcon icon={Delete02Icon} size={14} aria-hidden="true" />
                    </ConfirmAction>
                  </div>
                </div>

                <EditableText
                  multiline
                  placeholder="Ask a question"
                  label={field.type === "statement" ? "Statement heading" : "Label"}
                  value={field.label}
                  maxLength={140}
                  onChange={(label) => updateField(field.id, { label })}
                />

                {kind === "FORM" && field.type !== "hidden" && (
                  <AnswerPicker
                    form={form}
                    targetId={field.id}
                    value={field.label}
                    limit={140}
                    onChange={(label) => updateField(field.id, { label })}
                  />
                )}
                <SelectField
                  label="Type"
                  value={field.type}
                  options={FIELD_TYPES}
                  onChange={(nextType) => {
                    const patch = {
                      type: nextType,
                      ...(nextType === "matrix"
                        ? {
                            matrixRows: field.matrixRows || [
                              { id: "row-1", label: "First statement" },
                            ],
                            options:
                              field.options.length >= 2
                                ? field.options
                                : ["Disagree", "Neutral", "Agree"],
                          }
                        : {}),
                      dateLimit: ["date", "time", "daterange"].includes(nextType)
                        ? "future"
                        : undefined,
                      capacities: ["select", "multiselect"].includes(nextType)
                        ? field.capacities
                        : undefined,
                      allowOther: ["select", "multiselect"].includes(nextType)
                        ? field.allowOther
                        : undefined,
                      otherLabel: ["select", "multiselect"].includes(nextType)
                        ? field.otherLabel
                        : undefined,
                      randomizeOptions: ["select", "multiselect", "ranking"].includes(nextType)
                        ? field.randomizeOptions
                        : undefined,
                      lowLabel: ["scale", "rating"].includes(nextType) ? field.lowLabel : undefined,
                      highLabel: ["scale", "rating"].includes(nextType)
                        ? field.highLabel
                        : undefined,
                      validation: undefined,
                      maxLength: undefined,
                      group: nextType === "group" ? field.group || defaultGroup() : undefined,
                    };
                    if (
                      (nextType === "select" || nextType === "multiselect") &&
                      (!Array.isArray(field.options) || field.options.length === 0)
                    ) {
                      patch.options = ["Option 1", "Option 2"];
                    }
                    if (nextType === "ranking") {
                      patch.optionKeys = undefined;
                      patch.options =
                        Array.isArray(field.options) && field.options.length >= 2
                          ? field.options.slice(0, 15)
                          : ["Option 1", "Option 2", "Option 3"];
                    }
                    if (nextType === "rating") {
                      patch.min = 1;
                      patch.max = field.max && field.max <= 10 ? field.max : 5;
                    }
                    if (nextType === "scale") {
                      const nextMin =
                        Number.isInteger(field.min) && field.min >= 0 && field.min < 10
                          ? field.min
                          : 1;
                      const nextMax =
                        Number.isInteger(field.max) && field.max > nextMin && field.max <= 10
                          ? field.max
                          : Math.max(5, nextMin + 1);
                      patch.min = nextMin;
                      patch.max = nextMax;
                      patch.lowLabel = field.lowLabel ?? "Not at all";
                      patch.highLabel = field.highLabel ?? "Extremely";
                    }
                    if (nextType === "nps") {
                      patch.min = 0;
                      patch.max = 10;
                    }
                    if (nextType === "statement") {
                      patch.required = false;
                    }
                    if (nextType === "hidden") {
                      patch.required = false;
                      patch.paramName = field.paramName || field.id;
                    }
                    if (nextType === "file") {
                      patch.maxFileSizeMb = Math.min(field.maxFileSizeMb || 10, maxUploadMb);
                    }
                    updateField(field.id, patch);
                  }}
                />

                {field.type !== "hidden" && (
                  <EditableText
                    multiline
                    placeholder="Add a hint (optional)"
                    label={field.type === "statement" ? "Body text" : "Hint"}
                    value={field.description ?? ""}

                    maxLength={280}
                    onChange={(description) => updateField(field.id, { description })}
                  />
                )}

                {supportsPlaceholder && (
                  <Field
                    label="Placeholder"
                    value={field.placeholder ?? ""}
                    maxLength={140}
                    onChange={(placeholder) => updateField(field.id, { placeholder })}
                  />
                )}

                {presentationMode === "multistep" && field.type !== "hidden" && (
                  <SelectField
                    label="Step number"
                    value={String(field.step ?? 1)}
                    options={Array.from({ length: 30 }, (_, idx) => ({
                      id: String(idx + 1),
                      label: `Step ${idx + 1}`,
                    }))}
                    onChange={(val) =>
                      updateField(field.id, { step: Number.parseInt(val, 10) || 1 })
                    }
                  />
                )}

                {["scale", "nps"].includes(field.type) && (
                  <SelectField
                    label="Score range"
                    value={
                      (field.min ?? (field.type === "nps" ? 0 : 1)) +
                      "-" +
                      (field.max ?? (field.type === "nps" ? 10 : 5))
                    }
                    options={[3, 4, 5, 6, 7, 8, 9, 10].flatMap((max) =>
                      [0, 1].map((min) => ({
                        id: min + "-" + max,
                        label: min + "–" + max + (min === 0 && max === 10 ? " (NPS)" : ""),
                      })),
                    )}
                    onChange={(range) => {
                      const [min, max] = range.split("-").map(Number);
                      updateField(field.id, { min, max, type: range === "0-10" ? "nps" : "scale" });
                    }}
                  />
                )}
                {field.type === "file" && (
                  <SelectField
                    label="Maximum files"
                    value={String(field.maxFiles || 1)}
                    options={Array.from({ length: 10 }, (_, i) => ({
                      id: String(i + 1),
                      label: String(i + 1),
                    }))}
                    onChange={(value) => updateField(field.id, { maxFiles: Number(value) })}
                  />
                )}
                <FieldSettings
                  isForm={kind === "FORM"}
                  key={field.id}
                  field={field}
                  update={(patch) => updateField(field.id, patch)}
                />
                {field.type === "rating" && (
                  <SelectField
                    label="Scale size"
                    value={String(field.max ?? 5)}
                    options={[
                      { id: "3", label: "3 stars" },
                      { id: "5", label: "5 stars" },
                      { id: "7", label: "7 points" },
                      { id: "10", label: "10 stars" },
                    ]}
                    onChange={(val) =>
                      updateField(field.id, { min: 1, max: Number.parseInt(val, 10) || 5 })
                    }
                  />
                )}

                {field.type === "consent" && (
                  <>
                    <Field
                      label="Policy link label (optional)"
                      value={field.consentLinkLabel ?? ""}
                      maxLength={80}
                      placeholder="Read Privacy Policy"
                      onChange={(consentLinkLabel) => updateField(field.id, { consentLinkLabel })}
                    />
                    <Field
                      label="Policy URL (/privacy or https://)"
                      value={field.consentUrl ?? ""}
                      maxLength={500}
                      placeholder="/privacy"
                      onChange={(consentUrl) => updateField(field.id, { consentUrl })}
                      onBlur={() =>
                        updateField(field.id, {
                          consentUrl: sanitizeConsentUrl(field.consentUrl),
                        })
                      }
                    />
                  </>
                )}

                {field.type === "file" && (
                  <>
                    {kind === "FORM" && (
                      <Toggle
                        label="Private downloads"
                        checked={Boolean(field.privateUpload)}
                        disabled={!privateUploadsAvailable && !field.privateUpload}
                        hint={
                          privateUploadsAvailable
                            ? "Only people with access to responses can download new files."
                            : "A separate private storage bucket is required."
                        }
                        onChange={(privateUpload) => updateField(field.id, { privateUpload })}
                      />
                    )}
                    <SelectField
                      label={`Max file size (plan limit: ${maxUploadMb} MB)`}
                      value={String(Math.min(field.maxFileSizeMb ?? 10, maxUploadMb))}
                      options={[1, 5, 10, 25, 50]
                        .filter((mb) => mb <= maxUploadMb)
                        .map((mb) => ({ id: String(mb), label: `${mb} MB` }))}
                      onChange={(val) =>
                        updateField(field.id, {
                          maxFileSizeMb: Math.min(Number.parseInt(val, 10) || 10, maxUploadMb),
                        })
                      }
                    />
                    <ListField
                      label="Allowed MIME types (empty = PDF, docs & images)"
                      value={field.allowedMimeTypes}
                      placeholder="application/pdf, image/png, image/jpeg"
                      onChange={(allowedMimeTypes) => updateField(field.id, { allowedMimeTypes })}
                    />
                  </>
                )}

                {field.type === "hidden" && (
                  <Field
                    label="Query parameter name"
                    value={field.paramName ?? ""}
                    maxLength={60}
                    placeholder="utm_campaign"
                    onChange={(paramName) =>
                      updateField(field.id, {
                        paramName: paramName.replace(/[^a-z0-9_-]/gi, ""),
                      })
                    }
                  />
                )}
              </div>
            );
          })}
        </div>
      )}{" "}
      {!focusId && (
        <>
          <Disclosure title="Hidden URL fields" count={hiddenFields.length}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="m-0 text-micro text-product-text-secondary">
                Capture UTM tags or source IDs automatically from the form URL.
              </p>
              {hiddenFields.length < 20 && (
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  onClick={() =>
                    update({
                      hiddenFields: [
                        ...hiddenFields,
                        { id: makeHiddenId(), paramName: "utm_source", defaultValue: "" },
                      ],
                    })
                  }
                >
                  <HugeiconsIcon icon={Add01Icon} size={14} aria-hidden="true" />
                  Add param
                </Button>
              )}
            </div>
            {hiddenFields.map((item, idx) => (
              <div
                key={item.id}
                className="grid gap-2 rounded-md border border-product-border-subtle bg-product-bg-surface p-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-micro font-semibold text-product-text-secondary">
                    Param {idx + 1}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    type="button"
                    aria-label={`Remove hidden field ${item.paramName || idx + 1}`}
                    onClick={() =>
                      update({ hiddenFields: hiddenFields.filter((entry) => entry.id !== item.id) })
                    }
                  >
                    <HugeiconsIcon icon={Delete02Icon} size={14} aria-hidden="true" />
                  </Button>
                </div>
                <Field
                  label="URL param name"
                  value={item.paramName}
                  maxLength={60}
                  onChange={(paramName) => {
                    const cleaned = paramName.replace(/[^a-z0-9_-]/gi, "");
                    if (!cleaned) return;
                    update({
                      hiddenFields: hiddenFields.map((entry) =>
                        entry.id === item.id ? { ...entry, paramName: cleaned } : entry,
                      ),
                    });
                  }}
                />
                <Field
                  label="Fallback value (optional)"
                  value={item.defaultValue ?? ""}
                  maxLength={200}
                  onChange={(defaultValue) =>
                    update({
                      hiddenFields: hiddenFields.map((entry) =>
                        entry.id === item.id ? { ...entry, defaultValue } : entry,
                      ),
                    })
                  }
                />
              </div>
            ))}
          </Disclosure>
          {!settingsOnly && (
            <Disclosure title="Calculated values" count={form.calculations?.length || 0}>
              <CalculationsEditor form={form} update={update} />
            </Disclosure>
          )}
          {!settingsOnly && (
            <Disclosure title="Conditional logic" count={logicRules.length}>
              <LogicRulesEditor
                rules={logicRules}
                fields={customFields}
                hiddenFields={hiddenFields}
                endingScreens={endingScreens}
                onChange={(nextRules) => update({ logicRules: nextRules })}
              />
            </Disclosure>
          )}
          {(kind === "FORM" || endingScreens.length > 0) && (
            <Disclosure title="Endings" count={endingScreens.length}>
              <EndingsEditor
                form={form}
                isForm={kind === "FORM"}
                endings={endingScreens}
                onChange={(nextEndings) => update({ endingScreens: nextEndings })}
              />
            </Disclosure>
          )}
          {kind === "FORM" && (
            <>
              <Button
                variant="outline"
                size="sm"
                type="button"
                onClick={() => {
                  const url = URL.createObjectURL(
                    new Blob([JSON.stringify(portableForm(form), null, 2)], {
                      type: "application/json",
                    }),
                  );
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = "questions.json";
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(url), 1000);
                }}
              >
                Export questions as JSON
              </Button>
              <Toggle
                label="Review applications"
                checked={!!form.enableReviews}
                onChange={(enableReviews) => update({ enableReviews })}
                hint="Owners and admins can assign, approve or decline submitted responses."
              />
              <Disclosure title="Notifications">
                <SelectField
                  label="Email frequency"
                  value={form.noticeFrequency ?? "instant"}
                  options={[
                    { id: "instant", label: "Each response" },
                    { id: "daily", label: "Daily summary (UTC)" },
                  ]}
                  onChange={(noticeFrequency) => update({ noticeFrequency })}
                />
                <Toggle
                  label="Qualified responses only"
                  checked={!!form.noticeQualifiedOnly}
                  hint="Only responses that earn points and pass your rules qualify."
                  onChange={(noticeQualifiedOnly) => update({ noticeQualifiedOnly })}
                />
                {form.noticeFrequency !== "daily" && (
                  <Toggle
                    label="Include response details"
                    checked={form.noticeDetails !== false}
                    hint="Includes the respondent’s email, tags and answers."
                    onChange={(noticeDetails) => update({ noticeDetails })}
                  />
                )}
                <Toggle
                  label="Email workspace owners"
                  checked={form.notifyOwners !== false}
                  onChange={(notifyOwners) => update({ notifyOwners })}
                />
                <ListField
                  label={
                    form.notifyOwners === false
                      ? "Recipients (up to 5)"
                      : "Other recipients (up to 5)"
                  }
                  value={form.notifyEmails ?? []}
                  placeholder="team@example.com"
                  onChange={(entries) =>
                    update({
                      notifyEmails: [...new Set(entries.map((email) => email.toLowerCase()))],
                    })
                  }
                />
                {form.notifyEmails?.length > 5 ||
                form.notifyEmails?.some((email) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) ? (
                  <p role="alert" className="text-caption text-product-danger-text">
                    Enter up to five valid email addresses, separated by commas.
                  </p>
                ) : (
                  <p className="text-caption">Separate addresses with commas.</p>
                )}
              </Disclosure>
              <Disclosure title="Response edits">
                <Toggle
                  label="Allow corrections"
                  checked={Boolean(form.editHours)}
                  onChange={(enabled) =>
                    update({ editHours: enabled ? 24 : undefined, editableIds: [] })
                  }
                />
                {form.editHours && (
                  <>
                    <SelectField
                      label="Edit window"
                      value={String(form.editHours)}
                      options={[
                        { id: "1", label: "1 hour" },
                        { id: "24", label: "1 day" },
                        { id: "168", label: "7 days" },
                        { id: "720", label: "30 days" },
                      ]}
                      onChange={(v) => update({ editHours: Number(v) })}
                    />
                    <p className="text-caption">
                      Choose what people can change using their private link.
                    </p>
                    {customFields
                      .filter((f) => !["hidden", "statement", "consent", "file"].includes(f.type))
                      .map((f) => (
                        <Toggle
                          key={f.id}
                          label={f.label}
                          checked={form.editableIds?.includes(f.id) || false}
                          onChange={(value) =>
                            update({
                              editableIds: value
                                ? [...(form.editableIds || []), f.id]
                                : (form.editableIds || []).filter((id) => id !== f.id),
                            })
                          }
                        />
                      ))}
                  </>
                )}
              </Disclosure>
            </>
          )}
          <Disclosure title="Schedule & response cap">
            <LifecycleEditor
              projectId={projectId}
              lifecycle={form.lifecycle}
              onChange={(lifecycle) => update({ lifecycle })}
            />
          </Disclosure>
          <Disclosure title="Verification, consent & protection">
            <Toggle
              label="Require marketing consent checkbox"
              checked={form.requireConsent}
              onChange={(requireConsent) => update({ requireConsent })}
            />
            {form.requireConsent && (
              <Field
                label="Consent copy"
                value={form.consentLabel}
                multiline
                onChange={(consentLabel) => update({ consentLabel })}
              />
            )}
            {collectEmail && (
              <Toggle
                label="Verify email before accepting"
                checked={(form.doubleOptIn ?? true) && (form.verification ?? true)}
                onChange={(doubleOptIn) => update({ doubleOptIn, verification: doubleOptIn })}
              />
            )}
            {collectEmail && (
              <>
                <ListField
                  label="Allowed email domains (comma-separated, empty = all)"
                  value={form.allowedEmailDomains}
                  placeholder="company.com, partner.org"
                  onChange={(allowedEmailDomains) => update({ allowedEmailDomains })}
                />
                <ListField
                  label="Blocked email domains (comma-separated)"
                  value={form.blockedEmailDomains}
                  placeholder="competitor.com"
                  onChange={(blockedEmailDomains) => update({ blockedEmailDomains })}
                />
              </>
            )}
            <CountryMultiSelect
              label="Allowed countries (empty = all)"
              value={form.allowedCountries}
              onChange={(allowedCountries) => update({ allowedCountries })}
            />
            <CountryMultiSelect
              label="Blocked countries"
              value={form.blockedCountries}
              onChange={(blockedCountries) => update({ blockedCountries })}
            />
            {kind !== "FORM" && (
              <>
                <Toggle
                  label="Collect phone number field"
                  checked={form.collectPhone === true || form.requirePhone === true}
                  onChange={(collectPhone) =>
                    update(collectPhone ? { collectPhone } : { collectPhone, requirePhone: false })
                  }
                />
                {(form.collectPhone || form.requirePhone) && (
                  <Toggle
                    label="Require phone number"
                    checked={form.requirePhone === true}
                    onChange={(requirePhone) => update({ requirePhone })}
                  />
                )}
              </>
            )}
            <Toggle
              label="Bot protection (Cloudflare Turnstile)"
              checked={form.requireTurnstile === true}
              onChange={(requireTurnstile) => update({ requireTurnstile })}
            />
          </Disclosure>
        </>
      )}{" "}
    </div>
  );
}
