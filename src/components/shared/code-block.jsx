"use client";

import { Copy01Icon, Tick01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

function JsonCode({ code }) {
  if (!code.trimStart().startsWith("{") && !code.trimStart().startsWith("[")) return code;
  return code
    .split(/("(?:\\.|[^"\\])*"\s*:|"(?:\\.|[^"\\])*"|\b(?:true|false|null)\b|-?\b\d+(?:\.\d+)?\b)/g)
    .map((part, index) => {
      const tone = /^".*:\s*$/.test(part)
        ? "text-blue-700"
        : part.startsWith('"')
          ? "text-emerald-700"
          : /^(true|false|null)$/.test(part)
            ? "text-violet-700"
            : /^-?\d/.test(part)
              ? "text-amber-800"
              : undefined;
      return (
        <span key={index} className={tone}>
          {part}
        </span>
      );
    });
}

export function CodeBlock({
  code,
  label = "JSON",
  onChange,
  disabled,
  onCopy,
  placeholder,
  className,
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);
  useEffect(() => {
    setCopied(false);
  }, [code]);
  useEffect(() => () => clearTimeout(timer.current), []);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      onCopy?.();
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy. Select and copy the code instead.");
    }
  }
  const contentClass =
    "m-0 block h-56 w-full min-w-0 resize-none [field-sizing:fixed] overflow-auto border-0 bg-transparent p-4 font-product-mono text-xs leading-6 whitespace-pre text-product-text-primary outline-none";
  return (
    <div
      className={cn(
        "not-prose min-w-0 overflow-hidden rounded-lg border border-product-border-subtle bg-product-bg-inset/60",
        className,
      )}
    >
      <div className="flex h-10 items-center justify-between gap-3 border-b border-product-border-subtle px-3">
        <span className="truncate font-product-mono text-xs text-product-text-secondary">
          {label}
        </span>
        <Button
          type="button"
          variant="product-ghost"
          size="icon-sm"
          disabled={disabled || !code}
          aria-label={copied ? "Copied" : "Copy code"}
          onClick={copy}
        >
          <HugeiconsIcon
            icon={copied ? Tick01Icon : Copy01Icon}
            className="size-4"
            aria-hidden="true"
          />
        </Button>
      </div>
      {onChange ? (
        <Textarea
          aria-label={label}
          disabled={disabled}
          spellCheck={false}
          placeholder={placeholder}
          className={contentClass}
          value={code}
          onChange={(e) => onChange(e.target.value)}
          onBlur={() => {
            try {
              onChange(JSON.stringify(JSON.parse(code), null, 2));
            } catch {
              /* Keep incomplete input for editing. */
            }
          }}
        />
      ) : (
        <pre className={contentClass}>
          <code className="font-inherit block border-0 bg-transparent p-0 text-inherit">
            <JsonCode code={code} />
          </code>
        </pre>
      )}
    </div>
  );
}
