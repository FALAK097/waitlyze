"use client";

import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

export function Disclosure({ title, variant, className, children, ...props }) {
  return (
    <Collapsible
      className={cn(
        variant === "panel" &&
          "rounded-lg border border-product-border-subtle bg-product-bg-inset/40 px-3 py-1.5",
        variant === "faq" && "border-t border-wl-text/20 last:border-b",
        className,
      )}
      {...props}
    >
      <CollapsibleTrigger
        type="button"
        className={cn(
          "group/disclosure flex min-h-8 w-full cursor-pointer items-center justify-between gap-2 rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-ring",
          variant === "public-faq"
            ? "min-h-11 py-4 text-base font-semibold"
            : variant === "faq"
              ? "py-6 font-wl-heading text-xl font-bold"
              : variant === "link"
                ? "py-2 font-medium underline underline-offset-4"
                : variant === "panel"
                  ? "text-caption font-semibold text-product-text-primary"
                  : "text-caption font-medium",
        )}
      >
        <span>{title}</span>
        <HugeiconsIcon
          icon={ArrowDown01Icon}
          aria-hidden="true"
          className="size-4 shrink-0 transition-transform group-aria-expanded/disclosure:rotate-180 motion-reduce:transition-none"
        />
      </CollapsibleTrigger>
      <CollapsibleContent>{children}</CollapsibleContent>
    </Collapsible>
  );
}
