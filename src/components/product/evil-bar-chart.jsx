"use client";

import { AnalyticsDimensionIcon } from "@/components/product/analytics-dimension-icon";

const number = new Intl.NumberFormat();

export function EvilBarRows({ rows, kind, metric = "visitors" }) {
  const maximum = Math.max(1, ...rows.map((row) => row[metric]));
  return (
    <ol className="m-0 grid list-none p-0">
      {rows.map((row) => {
        const value = metric === "signups" ? row.signups : row.visitors;
        const width = (100 * value) / maximum;
        return (
          <li
            key={row.label}
            title={row.label + " · " + number.format(value)}
            className="relative isolate flex min-h-12 items-center gap-2.5 overflow-hidden border-t border-product-border-subtle px-3.5 py-2 text-xs first:border-t-0"
          >
            <span
              className="pointer-events-none absolute inset-y-2 left-0 -z-10 flex w-(--bar-w) min-w-0 items-stretch"
              aria-hidden="true"
              style={{ "--bar-w": `${width}%` }}
            >
              <span className="w-full rounded-r bg-analytics-blue/15" data-series={metric} />
            </span>
            <AnalyticsDimensionIcon label={row.label} kind={kind} code={row.code} />
            <span className="min-w-0 flex-1 truncate font-medium text-product-text-primary">
              {row.label}
            </span>
            <strong className="shrink-0 font-semibold text-product-text-primary tabular-nums">
              {number.format(value)}
            </strong>
          </li>
        );
      })}
    </ol>
  );
}
