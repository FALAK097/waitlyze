"use client";

import { useEffect, useState } from "react";

const STATUS_URL = "https://status.waitlyze.com";
const STATUS_API_URL = `${STATUS_URL}/index.json`;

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
  const label = healthy
    ? "System status: all systems operational"
    : checking
      ? "System status: checking"
      : "System status: an issue is reported or status is unavailable";

  return (
    <a
      href={STATUS_URL}
      aria-label={label}
      className="inline-flex min-h-10 items-center gap-3 rounded-full text-product-text-primary transition-colors hover:text-product-success-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900"
    >
      <span
        aria-hidden="true"
        className={`flex size-7 shrink-0 items-center justify-center rounded-full ${healthy ? "bg-product-success-bg" : checking ? "bg-product-bg-inset" : "bg-product-danger-bg"}`}
      >
        <span
          className={`size-3.5 rounded-full ${healthy ? "bg-product-success-text" : checking ? "bg-product-text-muted" : "bg-product-danger-text"}`}
        />
      </span>
      <span className="text-sm">System status</span>
    </a>
  );
}
