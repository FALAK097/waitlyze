import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { contactIndex } from "@/lib/campaigns/form-rules.mjs";
import { cn } from "@/lib/utils";

export function StudioPanel({ side, drawer, collapsed, open, close, trigger, children }) {
  const scroll = useRef(0);
  const title = side === "left" ? "Outline" : "Settings";
  const body = (
    <aside
      aria-label={title}
      className={cn(
        "min-h-0 overflow-auto bg-product-bg-surface",
        drawer ? "flex-1" : "shrink-0 border-product-border-subtle",
        !drawer && (side === "left" ? "w-library border-r" : "w-inspector border-l"),
        !drawer && collapsed && "hidden",
      )}
      ref={(node) => {
        if (node) node.scrollTop = scroll.current;
      }}
      onScroll={(event) => {
        scroll.current = event.currentTarget.scrollTop;
      }}
    >
      {children}
    </aside>
  );
  if (!drawer) return body;
  return (
    <Sheet
      open={open}
      onOpenChange={(value) => {
        if (!value) close();
      }}
    >
      <SheetContent
        side={side}
        finalFocus={trigger}
        className="data-[side=left]:w-full data-[side=right]:w-full"
      >
        <SheetTitle className="mx-4 mt-3">{title}</SheetTitle>
        {body}
        <div className="flex justify-between border-t border-product-border-subtle p-3">
          <Button variant="ghost" onClick={close}>
            Back
          </Button>
          <Button onClick={close}>Done</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function QuestionPicker({ types, onAdd, disabled }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const matches = types.filter((type) =>
    type.label.toLowerCase().includes(query.trim().replace(/^\//, "").toLowerCase()),
  );
  function choose(type) {
    if (types.find((item) => item.id === type)?.disabled) return;
    setOpen(false);
    onAdd(type);
  }
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setQuery("");
      }}
    >
      <DialogTrigger render={<Button disabled={disabled} size="sm" type="button" />}>
        Add question
      </DialogTrigger>
      <DialogContent className="max-h-dvh overflow-y-auto">
        <DialogTitle>Add question</DialogTitle>
        <Input
          aria-label="Search question types"
          placeholder="Search question types…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && matches.length) {
              e.preventDefault();
              choose(matches[0].id);
            }
          }}
        />
        <div className="grid gap-2 sm:grid-cols-2">
          {matches.map((type) => (
            <Button
              className="justify-start"
              type="button"
              variant="outline"
              disabled={type.disabled}
              key={type.id}
              onClick={() => choose(type.id)}
            >
              {type.label}
            </Button>
          ))}
          {!matches.length && <p role="status">No matching types.</p>}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function QuestionOutline({ form, active, select, children, update }) {
  function move(id, index) {
    const from = fields.findIndex((f) => f.id === id);
    if (from < 0 || from === index || !fields[index]) return;
    const next = fields.slice();
    const [field] = next.splice(from, 1);
    const target = fields[index];
    const step = target.step ?? fields[index + (from < index ? 1 : -1)]?.step ?? field.step ?? 1;
    if (grouped && id === "$contact") {
      const group = next.filter((f) => (f.step || 1) === step);
      index = from < index ? next.indexOf(group.at(-1)) + 1 : next.indexOf(group[0]);
    }
    next.splice(index, 0, grouped ? { ...field, step } : field);
    const position = next.findIndex((f) => f.id === "$contact");
    update({
      customFields: next.filter((f) => f.id !== "$contact"),
      ...(position >= 0
        ? { contactBefore: next.slice(position + 1).find((f) => f.type !== "hidden")?.id ?? "" }
        : {}),
    });
  }
  const email = form.collectEmail !== false && form.submissionPolicy !== "anonymous";
  const phone = form.collectPhone || form.requirePhone;
  const input = "w-full min-w-0 rounded-md border border-product-border-control p-2";
  function header(id) {
    const current = form.stepHeaders?.[id] || { title: "", description: "" };
    const change = (patch) =>
      update({ stepHeaders: { ...form.stepHeaders, [id]: { ...current, ...patch } } });
    return (
      <details className="my-2">
        <summary className="cursor-pointer">{current.title || "Edit step heading"}</summary>
        <input
          className={input}
          aria-label="Step title"
          placeholder="Optional title"
          maxLength={100}
          value={current.title}
          onChange={(e) => change({ title: e.target.value })}
        />
        <textarea
          className={input}
          aria-label="Step description"
          placeholder="Optional description"
          maxLength={500}
          value={current.description}
          onChange={(e) => change({ description: e.target.value })}
        />
      </details>
    );
  }
  const grouped = form.presentationMode === "multistep";
  const fields = [...(form.customFields || [])];
  if (grouped) fields.sort((a, b) => (a.step || 1) - (b.step || 1));
  if (email || phone || form.requireConsent)
    fields.splice(contactIndex(fields, form.presentationMode, form.contactBefore), 0, {
      id: "$contact",
      label: "Contact details",
    });
  return (
    <nav aria-label="Questions" className="grid gap-1 p-2.5 text-caption">
      {fields.map((field, i) => (
        <div
          key={field.id}
          className="min-w-0"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            move(e.dataTransfer.getData("application/x-question"), i);
          }}
        >
          {field.id !== "$contact" &&
            grouped &&
            (!i ||
              fields[i - 1].id === "$contact" ||
              (field.step || 1) !== (fields[i - 1].step || 1)) && (
              <div className="px-2 pt-3 pb-1 text-micro font-semibold text-product-text-secondary">
                Step {field.step || 1}
                {header("step-" + (field.step || 1))}
              </div>
            )}
          <div className="flex items-center">
            <Button
              type="button"
              variant="builder-drag-handle"
              size="auto"
              aria-label={"Move " + field.label}
              title="Drag or use arrow keys"
              draggable
              onDragStart={(e) => e.dataTransfer.setData("application/x-question", field.id)}
              onKeyDown={(e) => {
                if (["ArrowUp", "ArrowDown"].includes(e.key)) {
                  e.preventDefault();
                  move(field.id, i + (e.key === "ArrowUp" ? -1 : 1));
                }
              }}
            >
              ⠿
            </Button>
            {field.id === "$contact" ? (
              <div className="min-w-0 flex-1">
                <div className="px-2 text-micro font-semibold text-product-text-secondary">
                  {i + 1} · Contact details
                </div>
                {grouped && header("contact")}
                <details hidden={!email} id="contact-email" className="p-2">
                  <summary className="cursor-pointer">
                    {form.label || "Email address"} {form.requireEmail !== false ? "*" : ""}
                  </summary>
                  <div className="mt-2 grid gap-2">
                    <label>
                      Email label
                      <input
                        maxLength={80}
                        aria-label="Email label"
                        className={input}
                        value={form.label}
                        onChange={(e) => update({ label: e.target.value })}
                      />
                    </label>
                    <label>
                      Placeholder
                      <input
                        maxLength={120}
                        aria-label="Email placeholder"
                        className={input}
                        value={form.placeholder}
                        onChange={(e) => update({ placeholder: e.target.value })}
                      />
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={form.requireEmail !== false}
                        onChange={(e) => update({ requireEmail: e.target.checked })}
                      />{" "}
                      Required
                    </label>
                    <Button
                      type="button"
                      variant="product-inline-link"
                      size="auto"
                      onClick={() =>
                        update({
                          collectEmail: false,
                          requireEmail: false,
                          submissionPolicy: "anonymous",
                          verification: false,
                          doubleOptIn: false,
                          sendRespondentReceipt: false,
                        })
                      }
                    >
                      Remove email
                    </Button>
                  </div>
                </details>
                <details hidden={!phone} id="contact-phone" className="p-2">
                  <summary className="cursor-pointer">
                    Phone number {form.requirePhone ? "*" : ""}
                  </summary>
                  <label>
                    <input
                      type="checkbox"
                      checked={!!form.requirePhone}
                      onChange={(e) => update({ requirePhone: e.target.checked })}
                    />{" "}
                    Required
                  </label>
                  <Button
                    variant="product-inline-link"
                    size="auto"
                    className="block"
                    type="button"
                    onClick={() => update({ collectPhone: false, requirePhone: false })}
                  >
                    Remove phone
                  </Button>
                </details>
                {form.requireConsent && <p className="p-2">Consent</p>}
              </div>
            ) : (
              <Button
                variant="product-ghost"
                size="md"
                type="button"
                aria-pressed={field.id === active ? "true" : undefined}
                onClick={() => select(field.id)}
                className="w-full justify-start text-left whitespace-normal"
              >
                <span className="text-micro tabular-nums">{i + 1}</span>
                <span className="line-clamp-2 flex-1 wrap-anywhere">
                  {field.label || "Untitled question"}
                </span>
                {field.required && <span aria-label="Required">*</span>}
              </Button>
            )}
          </div>
        </div>
      ))}
      <div className="mt-2 grid">{children}</div>
    </nav>
  );
}

export function EditableText({ label, value, onChange, onEnter, multiline = false, ...props }) {
  const original = useRef(value);
  const Control = multiline ? Textarea : Input;
  return (
    <Control
      rows={multiline ? 2 : undefined}
      {...props}
      aria-label={label}
      value={value}
      onFocus={() => {
        original.current = value;
      }}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing) return;
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          onChange(original.current);
          e.currentTarget.blur();
        }
        if (e.key === "Enter" && onEnter) {
          e.preventDefault();
          onEnter();
        }
      }}
    />
  );
}

function CommittedOption({ value, onChange, onEnter, ...props }) {
  const [draft, setDraft] = useState(value);
  return (
    <EditableText
      {...props}
      value={draft}
      onChange={setDraft}
      onBlur={() => onChange(draft.trim())}
      onEnter={() => {
        onEnter?.(draft.trim());
      }}
    />
  );
}

export function OptionList({
  options,
  onChange,
  minOptions = 1,
  maxOptions = 40,
  commitOnBlur = false,
}) {
  const list = useRef(null);
  const OptionInput = commitOnBlur ? CommittedOption : EditableText;
  function add(index, base = options) {
    if (base.length >= maxOptions) return;
    let n = 1;
    while (base.includes(`Option ${n}`)) n += 1;
    onChange(base.toSpliced(index, 0, `Option ${n}`));
    requestAnimationFrame(() => list.current?.querySelectorAll("input")[index]?.select());
  }
  return (
    <div ref={list} className="grid gap-2">
      <span className="text-caption font-semibold">Choices</span>
      {options.map((option, index) => (
        <div key={commitOnBlur ? option : index} className="flex items-center gap-2">
          <OptionInput
            label={`Option ${index + 1}`}
            value={option}
            maxLength={100}
            onChange={(value) => onChange(options.with(index, value))}
            onEnter={(value) => add(index + 1, commitOnBlur ? options.with(index, value) : options)}
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={options.length <= minOptions}
            aria-label={`Remove option ${index + 1}`}
            onClick={() => onChange(options.toSpliced(index, 1))}
          >
            Remove
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={options.length >= maxOptions}
        onClick={() => add(options.length)}
      >
        Add option
      </Button>
    </div>
  );
}
