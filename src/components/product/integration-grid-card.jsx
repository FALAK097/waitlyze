"use client";

import Image from "next/image";

import { cn } from "@/lib/utils";

export function IntegrationGridCard({
  name,
  description,
  logo = null,
  logoNode = null,
  status = null,
  statusTone = "neutral",
  action,
}) {
  return (
    <div className="flex min-w-0 flex-col justify-between gap-4 rounded-xl border border-product-border-subtle bg-product-bg-surface p-4 transition-colors duration-150 hover:border-product-border-control">
      <div className="grid gap-3">
        <div className="flex items-center justify-between gap-2">
          {logoNode ? (
            logoNode
          ) : logo ? (
            <Image
              src={logo}
              width={32}
              height={32}
              alt=""
              unoptimized
              className="size-8 shrink-0 rounded-md object-contain"
            />
          ) : (
            <span
              className="grid size-8 shrink-0 place-items-center rounded-md bg-product-bg-inset text-xs font-semibold text-product-text-secondary uppercase"
              aria-hidden="true"
            >
              {String(name || "").slice(0, 2)}
            </span>
          )}
          {status ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-product-text-secondary">
              <i
                className={cn(
                  "size-1.75 shrink-0 rounded-full",
                  statusTone === "connected"
                    ? "bg-product-success-text"
                    : statusTone === "danger"
                      ? "bg-product-danger-text"
                      : "bg-product-text-secondary",
                )}
              />
              {status}
            </span>
          ) : null}
        </div>
        <div className="min-w-0">
          <h3 className="m-0! truncate text-sm! font-semibold! text-product-text-primary">
            {name}
          </h3>
          <p className="mt-1 mb-0 line-clamp-2 text-xs leading-relaxed text-product-text-secondary">
            {description}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">{action}</div>
    </div>
  );
}
