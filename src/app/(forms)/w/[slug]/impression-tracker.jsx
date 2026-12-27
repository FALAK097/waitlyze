"use client";

import { useEffect } from "react";

import { collectAttribution } from "@/utils/attribution";

const inFlight = new Set();

// Records one page-view impression per browser (server dedupes by
// waitListId + hypeSession). Renders nothing.
export function ImpressionTracker({ waitListId }) {
  useEffect(() => {
    if (!waitListId || typeof window === "undefined") return;
    try {
      const sessionKey = `wl_imp_${waitListId}`;
      if (sessionStorage.getItem(sessionKey) || inFlight.has(sessionKey)) return;

      let hypeSession = localStorage.getItem("hypeSession");
      if (!hypeSession) {
        hypeSession = crypto.randomUUID();
        localStorage.setItem("hypeSession", hypeSession);
      }

      inFlight.add(sessionKey);
      fetch("/api/p", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ waitListId, hypeSession, ...collectAttribution(waitListId) }),
        keepalive: true,
      })
        .then((response) => {
          if (response.ok) {
            try {
              sessionStorage.setItem(sessionKey, "1");
            } catch {
              // Ignore storage quota / privacy mode failures.
            }
          }
        })
        .catch(() => {
          // Do not persist sessionKey on blocked or failed requests so reloads retry.
        })
        .finally(() => {
          inFlight.delete(sessionKey);
        });
    } catch {
      // Impressions are best-effort; never break the page.
    }
  }, [waitListId]);
  return null;
}
