"use client";

import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { ToolCopyButton, ToolStatusBadge } from "@/components/tools/tool-ui";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

/**
 * Quiet collapsible banner shown on /waitlists/[id] when a campaign originated
 * from a Launch Lab ToolBlueprint.
 */
export function OriginatingBlueprintBanner({ blueprint, toolTitle }) {
  if (!blueprint?.payload) return null;
  const { payload } = blueprint;
  const checklist = payload.launchChecklist || [];
  const topFixes = payload.auditSummary?.topFixes || [];
  const bullets = payload.summaryBullets || [];
  const emailDrafts = payload.emailDrafts || [];
  const utmChannels = payload.utmPlan?.channels || [];
  const domainConfig = payload.domainConfig || null;

  return (
    <Collapsible className="mb-6 py-3">
      <CollapsibleTrigger className="flex w-full cursor-pointer items-center justify-between gap-2 text-left text-caption font-medium text-product-text-primary">
        <span>Saved plan from {toolTitle || blueprint.toolSlug}</span>
        <HugeiconsIcon
          icon={ArrowDown01Icon}
          size={15}
          aria-hidden="true"
          className="text-product-text-secondary"
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="mt-3 grid gap-4 pt-2 text-caption text-product-text-secondary">
        {bullets.length > 0 ? (
          <ul className="grid list-disc gap-1 pl-4">
            {bullets.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        ) : null}
        {topFixes.length > 0 ? (
          <div>
            <p className="font-medium text-product-text-primary">Audit fixes to verify</p>
            <ul className="mt-1 grid list-disc gap-1 pl-4">
              {topFixes.map((fix) => (
                <li key={fix}>{fix}</li>
              ))}
            </ul>
          </div>
        ) : null}
        {emailDrafts.length > 0 ? (
          <div className="grid gap-2">
            <p className="font-medium text-product-text-primary">
              Saved email drafts ({emailDrafts.length})
            </p>
            <div className="grid gap-2">
              {emailDrafts.map((draft) => (
                <div
                  key={`${draft.stage}-${draft.subject}`}
                  className="flex items-start justify-between gap-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-product-text-primary">
                      {draft.subject}
                    </p>
                    <p className="text-micro text-product-text-muted">
                      {draft.stage}
                      {draft.timing ? ` · ${draft.timing}` : ""}
                    </p>
                  </div>
                  <ToolCopyButton
                    text={`Subject: ${draft.subject}\n\n${draft.body}`}
                    label="Copy"
                  />
                </div>
              ))}
            </div>
          </div>
        ) : null}
        {utmChannels.length > 0 ? (
          <div className="grid gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium text-product-text-primary">
                UTM campaign: {payload.utmPlan?.campaign || "launch"} ({utmChannels.length}{" "}
                channels)
              </p>
              <ToolCopyButton
                text={utmChannels
                  .map(
                    (c) =>
                      `${c.channel}: utm_source=${c.source}&utm_medium=${c.medium}&utm_campaign=${payload.utmPlan?.campaign || "launch"}${c.content ? `&utm_content=${c.content}` : ""}`,
                  )
                  .join("\n")}
                label="Copy UTMs"
              />
            </div>
          </div>
        ) : null}
        {domainConfig?.domain ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-caption text-product-text-primary">
              Sending domain: <strong className="font-product-mono">{domainConfig.domain}</strong>
            </span>
            {typeof domainConfig.score === "number" ? (
              <ToolStatusBadge tone={domainConfig.score >= 80 ? "success" : "warning"}>
                DNS {domainConfig.score}/100
              </ToolStatusBadge>
            ) : null}
          </div>
        ) : null}
        {checklist.length > 0 ? (
          <div>
            <p className="font-medium text-product-text-primary">
              Launch checklist ({checklist.filter((c) => !c.completed).length} remaining)
            </p>
            <ul className="mt-1 grid gap-1">
              {checklist.slice(0, 8).map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2">
                  <span className={item.completed ? "line-through opacity-60" : ""}>
                    {item.title}
                  </span>
                  {item.dueDate ? (
                    <span className="font-product-mono text-micro text-product-text-muted">
                      {item.dueDate}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </CollapsibleContent>
    </Collapsible>
  );
}
