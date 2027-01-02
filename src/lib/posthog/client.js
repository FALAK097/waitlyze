"use client";

import { POSTHOG_RELAY_PREFIX } from "./proxy.mjs";

let clientInitialized = false;
let posthogInstance = null;
let posthogLoadPromise = null;

const SENSITIVE_TOKEN_PATTERN = /(?:draft|edit)\.[a-f0-9]{64}|wl2_[a-f0-9]{32}_[A-Za-z0-9_-]{43}/;

function containsSensitiveToken(value, seen = new WeakSet()) {
  if (typeof value === "string") return SENSITIVE_TOKEN_PATTERN.test(value);
  if (!value || typeof value !== "object") return false;
  if (seen.has(value)) return false;
  seen.add(value);
  if (Array.isArray(value)) {
    return value.some((item) => containsSensitiveToken(item, seen));
  }
  return Object.values(value).some((entry) => containsSensitiveToken(entry, seen));
}

function isLocalBrowserHost() {
  if (typeof window === "undefined") return false;
  const host = String(window.location.hostname || "")
    .toLowerCase()
    .replace(/\.$/, "");
  return (
    !host ||
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host === "[::1]" ||
    host.endsWith(".localhost")
  );
}

export function isExcludedPostHogPath(pathname) {
  if (!pathname) return false;
  return (
    pathname.startsWith("/w/") ||
    pathname.startsWith("/f/") ||
    pathname.startsWith("/forms/") ||
    pathname.startsWith("/domain")
  );
}

/**
 * The posthog-js module is loaded on demand (dynamic import) so its bundle —
 * roughly 100KB of SDK, surveys, and recorder code — never lands in the initial
 * page weight. Call sites that fire-and-forget events keep working; callers
 * that need the instance await this promise.
 */
export function loadPostHog() {
  if (posthogInstance) return Promise.resolve(posthogInstance);
  if (!posthogLoadPromise) {
    posthogLoadPromise = import("posthog-js").then((module) => module.default);
  }
  return posthogLoadPromise;
}

/**
 * The live SDK instance, or null while the module is still loading. Callers
 * that only need "stop recording if it started" checks use this.
 */
export function getPostHogInstance() {
  return posthogInstance;
}

function resolveUiHost(configuredHost) {
  const normalized = String(configuredHost || "")
    .trim()
    .toLowerCase();
  if (normalized.includes("eu.i.posthog.com") || normalized.includes("eu.posthog.com")) {
    return "https://eu.posthog.com";
  }
  return "https://us.posthog.com";
}

/**
 * Initializes the PostHog browser SDK through the first-party `/api/t` relay:
 * - Preserves anonymous session & distinct IDs across OAuth redirects so pre-signup
 *   attribution, UTMs, and session replays link cleanly to authenticated users.
 * - Keeps `person_profiles: "identified_only"` so anonymous browsing does not create
 *   identified person profiles until sign-in.
 * - Masks all inputs, passwords, emails, and marked sensitive elements in Session Replay.
 * - Automatically tags localhost/loopback traffic with `$internal_or_test_user` for
 *   PostHog's internal/test account filter cohort.
 * - Strictly excludes customer-hosted waitlist/form pages (`/w/*`, `/f/*`, `/forms/*`, and `/domain`).
 */
export async function initClientPostHog() {
  if (typeof window === "undefined" || clientInitialized) return posthogInstance;

  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
  const configuredHost = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com";

  if (!token) return posthogInstance;

  const pathname = window.location.pathname;
  // Never run or track on hosted customer waitlist pages (/w/* or custom domains)
  if (isExcludedPostHogPath(pathname)) {
    return posthogInstance;
  }

  try {
    const posthog = await loadPostHog();
    if (clientInitialized) return posthogInstance;
    clientInitialized = true;
    posthogInstance = posthog;
    posthog.init(token, {
      api_host: POSTHOG_RELAY_PREFIX,
      ui_host: resolveUiHost(configuredHost),
      person_profiles: "identified_only",
      persistence: "localStorage+cookie",
      capture_pageview: false, // Handled explicitly on navigation
      capture_pageleave: true,
      capture_exceptions:
        process.env.NODE_ENV !== "production" || isLocalBrowserHost()
          ? false
          : {
              capture_unhandled_errors: true,
              capture_unhandled_rejections: true,
              capture_console_errors: false,
            },
      autocapture: false, // Strict explicit business event tracking
      disable_session_recording: false,
      internal_or_test_user_hostname: /^(localhost|127\.0\.0\.1|\[::1\])$/i,
      session_recording: {
        maskAllInputs: true,
        maskTextSelector: "[data-ph-mask], [data-mask], .sensitive-data",
        blockSelector: "[data-ph-no-capture], .ph-no-capture",
        maskInputOptions: {
          password: true,
          email: true,
        },
      },
      before_send: (event) => {
        if (event?.properties && containsSensitiveToken(event.properties)) return null;
        if (event?.properties) event.properties.environment = process.env.NODE_ENV;
        if (event?.properties?.$current_url) {
          try {
            const urlObj = new URL(event.properties.$current_url);
            const cleanParams = new URLSearchParams();
            const allowed = new Set([
              "utm_source",
              "utm_medium",
              "utm_campaign",
              "utm_term",
              "utm_content",
              "ref",
              "source",
            ]);
            for (const [key, value] of urlObj.searchParams.entries()) {
              if (allowed.has(key.toLowerCase())) {
                cleanParams.set(key, value);
              }
            }
            urlObj.hash = "";
            urlObj.search = cleanParams.toString();
            event.properties.$current_url = urlObj.toString();
          } catch {
            // Keep unmodified if parsing fails
          }
        }
        return event;
      },
    });
  } catch (error) {
    clientInitialized = false;
    posthogInstance = null;
    posthogLoadPromise = null;
    console.warn("PostHog browser init failed:", error?.message || error);
  }

  return posthogInstance;
}

/**
 * Safe client-side event tracking helper. Fire-and-forget: the SDK loads on
 * demand and the event is captured once it is ready. Analytics failures must
 * never break UI.
 */
export function trackClientEvent(eventName, properties = {}, options = undefined) {
  if (typeof window === "undefined") return;
  loadPostHog()
    .then(async (posthog) => {
      if (!clientInitialized) await initClientPostHog();
      posthog?.capture(eventName, properties, options);
    })
    .catch(() => {
      // Fail open: analytics failures must never break UI
    });
}

/**
 * Identify authenticated user in PostHog.
 * Uses internal CUID/UUID (never raw emails as distinctId).
 */
export function identifyClientUser(userId, userProperties = {}, userPropertiesSetOnce = undefined) {
  if (typeof window === "undefined" || !userId) return;
  loadPostHog()
    .then(async (posthog) => {
      if (!clientInitialized) await initClientPostHog();
      if (userPropertiesSetOnce && Object.keys(userPropertiesSetOnce).length > 0) {
        posthog?.identify(String(userId), userProperties, userPropertiesSetOnce);
      } else {
        posthog?.identify(String(userId), userProperties);
      }
    })
    .catch(() => {
      // Fail open
    });
}

/**
 * Update person properties ($set / $set_once) for the current PostHog user.
 */
export function setClientPersonProperties(userProperties = {}, userPropertiesSetOnce = undefined) {
  if (typeof window === "undefined") return;
  loadPostHog()
    .then(async (posthog) => {
      if (!clientInitialized) await initClientPostHog();
      posthog?.setPersonProperties?.(userProperties, userPropertiesSetOnce);
    })
    .catch(() => {
      // Fail open
    });
}

/**
 * Associate active session with a workspace group in PostHog.
 */
export function setClientGroup(workspaceId, groupProperties = {}) {
  if (typeof window === "undefined" || !workspaceId) return;
  loadPostHog()
    .then(async (posthog) => {
      if (!clientInitialized) await initClientPostHog();
      posthog?.group("company", String(workspaceId), groupProperties);
    })
    .catch(() => {
      // Fail open
    });
}

/**
 * Reset PostHog identity on logout.
 */
export function resetClientUser() {
  if (typeof window === "undefined") return;
  try {
    if (clientInitialized) posthogInstance?.reset();
  } catch {
    // Fail open
  }
}

const reportedErrors = new WeakSet();

export async function captureClientException(error, source) {
  if (
    !error ||
    typeof window === "undefined" ||
    process.env.NODE_ENV !== "production" ||
    isLocalBrowserHost() ||
    isExcludedPostHogPath(window.location.pathname)
  )
    return;
  if (typeof error === "object") {
    if (reportedErrors.has(error)) return;
    reportedErrors.add(error);
  }
  try {
    const client = await initClientPostHog();
    client?.captureException(error, { source, service: "web", digest: error.digest });
  } catch {
    // Reporting must never break the recovery screen.
  }
}
