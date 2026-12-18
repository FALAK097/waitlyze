"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

const STATUS_URL = "https://status.waitlyze.com";
const STATUS_API_URL = `${STATUS_URL}/index.json`;

const STATE_LABELS = {
  operational: "All systems operational",
  checking: "Checking status",
  issue: "Service issue reported",
};

export default function SystemStatusLink() {
  const [status, setStatus] = useState("checking");

  useEffect(() => {
    let active = true;

    async function refreshStatus() {
      try {
        const response = await fetch(STATUS_API_URL, { cache: "no-store" });
        if (!response.ok) throw new Error("Status request failed");
        const payload = await response.json();
        const aggregateState = payload?.data?.attributes?.aggregate_state;
        if (active) setStatus(aggregateState === "operational" ? "operational" : "issue");
      } catch {
        if (active) setStatus("issue");
      }
    }

    void refreshStatus();
    const interval = window.setInterval(refreshStatus, 60_000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  const healthy = status === "operational";
  const checking = status === "checking";

  return (
    <a
      href={STATUS_URL}
      aria-label={`System status: ${STATE_LABELS[status]}`}
      className="inline-flex items-center gap-1.5 rounded-sm transition-colors hover:text-product-text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex size-3 shrink-0 items-center justify-center rounded-full",
          healthy
            ? "bg-product-success-bg"
            : checking
              ? "bg-product-bg-inset motion-safe:animate-pulse"
              : "bg-product-danger-bg",
        )}
      >
        <span
          className={cn(
            "size-1.5 rounded-full",
            healthy
              ? "bg-product-success-text"
              : checking
                ? "bg-product-text-muted"
                : "bg-product-danger-text",
          )}
        />
      </span>
      <span className="whitespace-nowrap">{STATE_LABELS[status]}</span>
    </a>
  );
}
