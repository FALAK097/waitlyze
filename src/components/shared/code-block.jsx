"use client";

import { Copy01Icon, Tick01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const languages = {
  json: "json",
  html: "html",
  javascript: "javascript",
  js: "javascript",
  jsx: "jsx",
  typescript: "typescript",
  ts: "typescript",
  tsx: "tsx",
  shell: "bash",
  bash: "bash",
  sh: "bash",
  css: "css",
  text: "text",
};
let highlighter;
function loadHighlighter() {
  highlighter ??= Promise.all([
    import("shiki/core"),
    import("shiki/engine/javascript"),
    import("shiki/themes/github-light.mjs"),
    import("shiki/langs/json.mjs"),
    import("shiki/langs/html.mjs"),
    import("shiki/langs/javascript.mjs"),
    import("shiki/langs/jsx.mjs"),
    import("shiki/langs/typescript.mjs"),
    import("shiki/langs/tsx.mjs"),
    import("shiki/langs/bash.mjs"),
    import("shiki/langs/css.mjs"),
  ]).then(([{ createHighlighterCore }, { createJavaScriptRegexEngine }, theme, ...grammars]) =>
    createHighlighterCore({
      themes: [theme.default],
      langs: grammars.map((grammar) => grammar.default),
      engine: createJavaScriptRegexEngine(),
    }),
  );
  return highlighter;
}
function HighlightedCode({ code, language }) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    let active = true;
    if (language !== "text") {
      loadHighlighter()
        .then((engine) => {
          const { tokens } = engine.codeToTokens(code, { lang: language, theme: "github-light" });
          if (active) setResult({ code, language, tokens });
        })
        .catch(() => {
          /* Plain text stays selectable if highlighting cannot load. */
        });
    }
    return () => {
      active = false;
    };
  }, [code, language]);
  if (result?.code !== code || result?.language !== language) return code;
  return result.tokens.map((line, index) => (
    <span key={index}>
      {line.map((token, tokenIndex) => (
        <span key={tokenIndex} style={{ color: token.color }}>
          {token.content}
        </span>
      ))}
      {index < result.tokens.length - 1 ? "\n" : ""}
    </span>
  ));
}

export function CodeBlock({
  code,
  label = "JSON",
  language,
  onChange,
  disabled,
  onCopy,
  placeholder,
  className,
}) {
  const resolvedLanguage = languages[(language || label).toLowerCase()] || "text";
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
    "m-0 block max-h-96 w-full min-w-0 resize-none [field-sizing:fixed] overflow-auto border-0 bg-transparent p-4 font-product-mono text-xs leading-6 whitespace-pre text-product-text-primary outline-none";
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
        <span role="status" className="sr-only">
          {copied ? "Code copied to clipboard" : ""}
        </span>
      </div>
      {onChange ? (
        <Textarea
          aria-label={label}
          disabled={disabled}
          spellCheck={false}
          placeholder={placeholder}
          className={cn(contentClass, "h-56")}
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
        <pre
          tabIndex={0}
          aria-label={label}
          className={cn(
            contentClass,
            "focus-visible:ring-2 focus-visible:ring-product-focus focus-visible:ring-inset",
          )}
        >
          <code className="font-inherit block border-0 bg-transparent p-0 text-inherit">
            <HighlightedCode code={code} language={resolvedLanguage} />
          </code>
        </pre>
      )}
    </div>
  );
}
