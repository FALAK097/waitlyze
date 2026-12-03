"use client";

import Image from "next/image";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
  const badgeVariant =
    statusTone === "danger" ? "destructive" : statusTone === "connected" ? "secondary" : "outline";

  return (
    <Card className="min-w-0 justify-between">
      <CardHeader>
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
              <Badge variant={badgeVariant}>
                {statusTone === "connected" || statusTone === "danger" ? (
                  <i
                    className={cn(
                      "size-1.5 shrink-0 rounded-full",
                      statusTone === "connected"
                        ? "bg-product-success-text"
                        : "bg-product-danger-text",
                    )}
                  />
                ) : null}
                <span>{status}</span>
              </Badge>
            ) : null}
          </div>
          <div className="min-w-0">
            <CardTitle>
              <span className="block truncate text-sm font-semibold text-product-text-primary">
                {name}
              </span>
            </CardTitle>
            <CardDescription>
              <span className="mt-1 line-clamp-2 text-xs leading-relaxed text-product-text-secondary">
                {description}
              </span>
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="mt-auto">
        <div className="flex items-center gap-2">{action}</div>
      </CardContent>
    </Card>
  );
}
