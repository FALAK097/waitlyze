"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

export function WaitlistNav({ id, workspaceId, canSendEmail, kind = "WAITLIST" }) {
  const pathname = usePathname();
  const root = `/waitlists/${id}`;
  const isForm = kind === "FORM";
  const tabs = [
    [root, "Builder"],
    [`${root}/subscribers`, isForm ? "Responses" : "Signups"],
    ...(canSendEmail && !isForm ? [[`${root}/emails`, "Emails"]] : []),
    [`${root}/analytics`, isForm ? "Insights" : "Analytics"],
    ...(canSendEmail
      ? [
          [
            `/settings?section=integrations&workspaceId=${encodeURIComponent(workspaceId)}&projectId=${encodeURIComponent(id)}`,
            "Connect",
          ],
        ]
      : []),
    [`${root}/settings`, "Settings"],
  ];
  const isCurrent = (href) =>
    href === root ? pathname === root : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <nav
      aria-label="Project sections"
      className="no-scrollbar -me-2.5 flex gap-5 overflow-x-auto pb-0 motion-reduce:snap-none max-[480px]:snap-x max-sm:me-0 max-sm:w-full max-sm:flex-wrap max-sm:gap-x-3 max-sm:gap-y-0 max-sm:px-4"
    >
      {tabs.map(([href, label]) => (
        <Link
          key={href}
          href={href}
          aria-current={isCurrent(href) ? "page" : undefined}
          className={cn(
            "inline-flex min-h-11 items-center border-b-2 border-transparent px-0 py-2.5 text-sm font-medium whitespace-nowrap text-product-text-secondary no-underline hover:text-product-text-primary max-[480px]:snap-start max-sm:text-xs",
            isCurrent(href) && "border-product-accent-solid text-product-text-primary",
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
