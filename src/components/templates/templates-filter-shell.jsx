"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

/**
 * Switches visible template grids between All, Waitlists, and Forms while
 * keeping all SSR-rendered template cards present in the DOM for crawlers.
 */
export function TemplatesFilterShell({
  totalCount,
  waitlistCount,
  formCount,
  waitlistSection,
  formSection,
}) {
  const [kind, setKind] = useState("ALL");

  return (
    <div className="grid gap-8">
      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Template category"
      >
        {[
          { id: "ALL", label: `All (${totalCount})` },
          { id: "WAITLIST", label: `Waitlists (${waitlistCount})` },
          { id: "FORM", label: `Forms (${formCount})` },
        ].map((tab) => (
          <Button
            key={tab.id}
            type="button"
            size="sm"
            variant={kind === tab.id ? "default" : "outline"}
            aria-pressed={kind === tab.id}
            onClick={() => setKind(tab.id)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {kind !== "FORM" && waitlistSection}
      {kind !== "WAITLIST" && formSection}
    </div>
  );
}
