"use client";

import { GemIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const upgradeCtaClasses = cn(
  "h-auto gap-1.5 rounded-full bg-transparent px-3 py-1.5 text-xs font-semibold text-primary",
  "hover:bg-primary/10 hover:text-primary",
);

export function UpgradeButton({
  className,
  label = "Upgrade",
  workspaceId = null,
  size = "sm",
  variant = "ghost",
}) {
  const href = workspaceId
    ? `/settings?section=billing&workspaceId=${encodeURIComponent(workspaceId)}`
    : "/settings?section=billing";

  return (
    <Link
      href={href}
      className={cn(
        buttonVariants({ variant, size }),
        variant === "ghost" && upgradeCtaClasses,
        className,
      )}
    >
      <HugeiconsIcon icon={GemIcon} className="size-3.5 shrink-0" aria-hidden="true" />
      {label}
    </Link>
  );
}
