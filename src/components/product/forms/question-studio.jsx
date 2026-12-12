import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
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

export function QuestionOutline({ form, active, select, children }) {
  const grouped = form.presentationMode === "multistep";
  const fields = [...(form.customFields || [])];
  if (grouped) fields.sort((a, b) => (a.step || 1) - (b.step || 1));
  return (
    <nav aria-label="Questions" className="grid gap-1 p-2.5 text-caption">
      {fields.map((field, i) => (
        <div key={field.id} className="min-w-0">
          {grouped && (!i || (field.step || 1) !== (fields[i - 1].step || 1)) && (
            <div className="px-2 pt-3 pb-1 text-micro font-semibold text-product-text-secondary">
              Step {field.step || 1}
            </div>
          )}
          <button
            type="button"
            aria-current={field.id === active ? "true" : undefined}
            onClick={() => select(field.id)}
            className="flex w-full cursor-pointer items-baseline gap-2 rounded-lg px-2 py-2.5 text-left text-product-text-secondary hover:bg-product-bg-inset aria-current:bg-product-bg-inset aria-current:font-semibold aria-current:text-product-text-primary"
          >
            <span className="text-micro tabular-nums">{i + 1}</span>
            <span className="line-clamp-2 flex-1 wrap-anywhere">
              {field.label || "Untitled question"}
            </span>
            {field.required && <span aria-label="Required">*</span>}
          </button>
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

export function OptionList({ options, onChange }) {
  const list = useRef(null);
  function add(index) {
    if (options.length >= 40) return;
    onChange(options.toSpliced(index, 0, `Option ${options.length + 1}`));
    requestAnimationFrame(() => list.current?.querySelectorAll("input")[index]?.select());
  }
  return (
    <div ref={list} className="grid gap-2">
      <span className="text-caption font-semibold">Choices</span>
      {options.map((option, index) => (
        <div key={index} className="flex items-center gap-2">
          <EditableText
            label={`Option ${index + 1}`}
            value={option}
            maxLength={100}
            onChange={(value) => onChange(options.with(index, value))}
            onEnter={() => add(index + 1)}
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={options.length === 1}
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
        disabled={options.length >= 40}
        onClick={() => add(options.length)}
      >
        Add option
      </Button>
    </div>
  );
}
