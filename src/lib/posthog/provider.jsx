"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, Suspense } from "react";

import { getAiSource } from "./ai-source.mjs";
import { getPostHogInstance, initClientPostHog, isExcludedPostHogPath } from "./client";
import { POSTHOG_EVENTS } from "./events.mjs";

const ALLOWED_QUERY_PARAMS = new Set([
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "ref",
  "source",
]);

function buildSanitizedUrl(origin, pathname, searchParams) {
  if (!searchParams) return `${origin}${pathname}`;
  const cleanParams = new URLSearchParams();
  for (const [key, value] of searchParams.entries()) {
    if (ALLOWED_QUERY_PARAMS.has(key.toLowerCase())) {
      cleanParams.set(key, value);
    }
  }
  const queryString = cleanParams.toString();
  return queryString ? `${origin}${pathname}?${queryString}` : `${origin}${pathname}`;
}

function isMarketingAcquisitionPath(pathname) {
  return (
    pathname === "/" ||
    pathname === "/docs" ||
    pathname.startsWith("/docs/") ||
    pathname.startsWith("/features") ||
    pathname.startsWith("/about") ||
    pathname.startsWith("/tools") ||
    pathname.startsWith("/research") ||
    pathname.startsWith("/templates") ||
    pathname.startsWith("/blog") ||
    pathname.startsWith("/pricing") ||
    pathname.startsWith("/compare") ||
    pathname.startsWith("/alternatives")
  );
}

function safeReferrerDomain() {
  if (typeof document === "undefined" || !document.referrer) return undefined;
  try {
    return new URL(document.referrer).hostname || undefined;
  } catch {
    return undefined;
  }
}

function PostHogPageViewTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const documentCampaignSource = useRef("");

  useEffect(() => {
    if (!pathname) return;

    // document.referrer survives SPA navigation. Retain an explicit campaign
    // until another explicit source replaces it, so dropping query parameters
    // cannot turn a newsletter campaign into an AI referral.
    const explicitSource = searchParams?.get("utm_source") || "";
    if (explicitSource.trim()) documentCampaignSource.current = explicitSource;
    const attributionSource = documentCampaignSource.current;

    // Route policy: immediately disable recording and tracking on customer waitlist routes
    if (isExcludedPostHogPath(pathname)) {
      const existing = getPostHogInstance();
      if (!existing) return;
      if (typeof existing.stopSessionRecording === "function") {
        existing.stopSessionRecording();
      }
      if (typeof existing.set_config === "function") {
        existing.set_config({
          disable_session_recording: true,
          opt_out_capturing_by_default: true,
        });
      }
      return;
    }

    // Defer SDK init and pageview capture until the main thread is idle so the
    // PostHog bundle (loaded on demand) never competes with first paint or
    // hydration on slow devices. `timeout` guarantees the capture still runs
    // on busy pages.
    const scheduleIdle =
      window.requestIdleCallback ?? ((callback) => window.setTimeout(callback, 300));
    const cancelIdle = window.cancelIdleCallback ?? ((handle) => window.clearTimeout(handle));
    const handle = scheduleIdle(
      () => {
        initClientPostHog()
          .then((posthog) => {
            if (!posthog) return;

            if (typeof posthog.set_config === "function") {
              posthog.set_config({
                opt_out_capturing_by_default: false,
                persistence: "localStorage+cookie",
                disable_session_recording: false,
              });
            }
            if (
              typeof posthog.sessionRecordingStarted === "function" &&
              !posthog.sessionRecordingStarted() &&
              typeof posthog.startSessionRecording === "function"
            ) {
              posthog.startSessionRecording();
            }

            const sanitizedUrl = buildSanitizedUrl(window.location.origin, pathname, searchParams);
            const utmSource = searchParams?.get("utm_source") || undefined;
            const utmMedium = searchParams?.get("utm_medium") || undefined;
            const utmCampaign = searchParams?.get("utm_campaign") || undefined;

            const referrerDomain = safeReferrerDomain();
            const aiSource = getAiSource(attributionSource, referrerDomain);

            posthog.capture("$pageview", {
              $current_url: sanitizedUrl,
              page_path: pathname,
              ai_source: aiSource,
              utm_source: utmSource,
              utm_medium: utmMedium,
              utm_campaign: utmCampaign,
            });

            if (isMarketingAcquisitionPath(pathname)) {
              if (aiSource) {
                // First observed AI touch, not a claim about the first-ever visit.
                posthog.register_once({
                  first_ai_source: aiSource,
                  first_ai_landing_path: pathname,
                });
              }
              posthog.capture(POSTHOG_EVENTS.MARKETING_PAGE_VIEWED, {
                page_path: pathname,
                page_type: pathname === "/" ? "landing" : pathname.slice(1).split("/")[0],
                utm_source: utmSource,
                utm_medium: utmMedium,
                utm_campaign: utmCampaign,
                referrer_domain: referrerDomain,
                ai_source: aiSource,
              });
            }
          })
          .catch(() => {
            // Analytics failures must never break the page.
          });
      },
      { timeout: 2000 },
    );

    return () => cancelIdle(handle);
  }, [pathname, searchParams]);

  return null;
}

export function PostHogProvider({ children }) {
  return (
    <>
      <Suspense fallback={null}>
        <PostHogPageViewTracker />
      </Suspense>
      {children}
    </>
  );
}
