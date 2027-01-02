"use client";

import { ArrowRight02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { skipSetupOnboarding } from "@/app/actions/onboarding";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

export function ResumeOnboardingBanner({ workspaceId, stepId = "attribution" }) {
  const [dismissed, setDismissed] = useState(false);
  const [dismissing, setDismissing] = useState(false);

  if (dismissed) return null;

  async function handleDismiss() {
    if (dismissing) return;
    setDismissing(true);
    try {
      const result = await skipSetupOnboarding({
        stepId: stepId === "connect" ? "connect" : "attribution",
        stepNumber: stepId === "connect" ? 4 : 3,
        expectedWorkspaceId: workspaceId,
      });
      if (result?.ok) {
        setDismissed(true);
        return;
      }
      toast.error(result?.message || "Could not dismiss setup banner.");
    } catch {
      toast.error("Could not dismiss setup banner.");
    } finally {
      setDismissing(false);
    }
  }

  return (
    <div
      role="region"
      aria-label="Resume setup"
      className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-product-border-subtle bg-product-bg-surface px-4 py-3"
    >
      <p className="m-0 text-sm font-medium text-product-text-primary">
        Finish setting up your workspace
      </p>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="product-ghost"
          size="sm"
          disabled={dismissing}
          onClick={handleDismiss}
          className="h-9 gap-1.5 px-3 text-caption"
        >
          {dismissing ? <Spinner className="size-3.5" /> : null}
          Dismiss
        </Button>
        <Button
          nativeButton={false}
          variant="product-accent"
          size="sm"
          className="h-9 gap-1.5 px-3.5 text-caption font-semibold"
          render={<Link href="/onboarding" />}
        >
          <span>Resume setup</span>
          <HugeiconsIcon icon={ArrowRight02Icon} className="size-3.5" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
