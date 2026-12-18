import { Add01Icon, Delete02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { Button } from "@/components/ui/button";

import { Field, Toggle } from "../snapshot-editor-fields";
import { AnswerPicker } from "./answer-picker";

function makeEndingId() {
  return `end-${crypto.randomUUID().slice(0, 8).toLowerCase()}`;
}

function normalizeButtonUrl(raw) {
  const next = String(raw || "").trim();
  if (!next) return "";
  if (next.startsWith("/") && !next.startsWith("//")) return next;
  if (/^https:\/\//i.test(next)) return next;
  if (/^http:\/\//i.test(next)) return `https://${next.slice(7)}`;
  return `https://${next}`;
}

/**
 * Inspector editor for branching post-submission ending screens (up to 10 per project).
 */
export function EndingsEditor({ form, endings = [], onChange, isForm }) {
  const safeEndings = Array.isArray(endings) ? endings : [];

  const updateEnding = (id, patch) => {
    onChange(safeEndings.map((ending) => (ending.id === id ? { ...ending, ...patch } : ending)));
  };

  const addEnding = () => {
    onChange([
      ...safeEndings,
      {
        id: makeEndingId(),
        title: safeEndings.length === 0 ? "Thanks for submitting" : "Qualified next step",
        body: "We received your response and will follow up shortly.",
        buttonLabel: "",
        buttonUrl: "",
        showReferralCard: false,
      },
    ]);
  };

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="m-0 text-micro text-product-text-secondary">
          Route respondents to custom endings via Conditional Logic rules.
        </p>
        {safeEndings.length < 10 && (
          <Button variant="outline" size="sm" type="button" onClick={addEnding}>
            <HugeiconsIcon icon={Add01Icon} size={14} aria-hidden="true" />
            Add ending
          </Button>
        )}
      </div>

      {safeEndings.map((ending, index) => (
        <div
          key={ending.id}
          className="grid gap-2.5 rounded-lg border border-product-border-subtle bg-product-bg-surface p-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-micro font-semibold text-product-text-secondary">
              Ending {index + 1} · {ending.id}
            </span>
            <Button
              variant="ghost"
              size="icon-sm"
              type="button"
              aria-label={`Remove ending ${index + 1}`}
              onClick={() => onChange(safeEndings.filter((entry) => entry.id !== ending.id))}
            >
              <HugeiconsIcon icon={Delete02Icon} size={14} aria-hidden="true" />
            </Button>
          </div>

          <Field
            label="Heading"
            value={ending.title ?? ""}
            maxLength={140}
            onChange={(title) => updateEnding(ending.id, { title })}
          />

          {isForm && form && (
            <AnswerPicker
              form={form}
              title="Insert answer into heading"
              targetLabel="heading"
              value={ending.title ?? ""}
              limit={140}
              onChange={(title) => updateEnding(ending.id, { title })}
            />
          )}

          <Field
            label="Message"
            multiline
            value={ending.body ?? ""}
            maxLength={600}
            onChange={(body) => updateEnding(ending.id, { body })}
          />

          {isForm && form && (
            <AnswerPicker
              form={form}
              title="Insert answer into message"
              targetLabel="message"
              value={ending.body}
              limit={600}
              onChange={(body) => updateEnding(ending.id, { body })}
            />
          )}
          {isForm && (
            <Toggle
              label="Booking link for qualified responses"
              checked={!!ending.bookingOnly}
              onChange={(bookingOnly) =>
                updateEnding(ending.id, {
                  bookingOnly,
                  buttonLabel: ending.buttonLabel || "Book a time",
                })
              }
              hint="Only people with a positive score who qualify see this link. Scheduling happens on the booking site."
            />
          )}
          <Field
            label="Button text (optional)"
            value={ending.buttonLabel ?? ""}
            maxLength={40}
            placeholder="Book a call"
            onChange={(buttonLabel) => updateEnding(ending.id, { buttonLabel })}
          />

          <Field
            label={ending.bookingOnly ? "Booking URL (https://)" : "Button URL (/path or https://)"}
            value={ending.buttonUrl ?? ""}
            maxLength={500}
            placeholder="https://cal.com/your-team"
            onChange={(buttonUrl) => updateEnding(ending.id, { buttonUrl })}
            onBlur={() =>
              updateEnding(ending.id, { buttonUrl: normalizeButtonUrl(ending.buttonUrl) })
            }
          />

          {!isForm && (
            <Toggle
              label="Show referral share card on this ending"
              checked={ending.showReferralCard === true}
              onChange={(showReferralCard) => updateEnding(ending.id, { showReferralCard })}
            />
          )}
        </div>
      ))}
    </div>
  );
}
