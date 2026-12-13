"use client";

import { CodeIcon, Edit02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { Button } from "@/components/ui/button";

export function EmailComposerModeBar({ mode, setMode }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Email editor mode">
        <Button
          type="button"
          variant="product-toggle"
          size="product-toggle"
          aria-pressed={mode === "visual"}
          onClick={() => setMode("visual")}
        >
          <HugeiconsIcon icon={Edit02Icon} size={16} aria-hidden="true" /> Visual editor
        </Button>
        <Button
          type="button"
          variant="product-toggle"
          size="product-toggle"
          aria-pressed={mode === "html"}
          onClick={() => setMode("html")}
        >
          <HugeiconsIcon icon={CodeIcon} size={16} aria-hidden="true" /> HTML
        </Button>
      </div>
    </div>
  );
}
