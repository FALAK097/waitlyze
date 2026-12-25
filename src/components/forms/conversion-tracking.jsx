"use client";

import { useEffect } from "react";

const ID = /^[A-Za-z0-9_-]{3,120}$/;
const scriptLoads = new Map();

function loadScript(src, id) {
  if (scriptLoads.has(id)) return scriptLoads.get(id);
  const existing = document.getElementById(id);
  if (existing) {
    const pending =
      existing.dataset.waitlyzeLoaded === "true"
        ? Promise.resolve()
        : new Promise((resolve) => {
            existing.addEventListener("load", resolve, { once: true });
            existing.addEventListener("error", resolve, { once: true });
          });
    scriptLoads.set(id, pending);
    return pending;
  }
  const script = document.createElement("script");
  script.id = id;
  script.async = true;
  script.src = src;
  const loaded = new Promise((resolve) => {
    const settle = () => {
      script.dataset.waitlyzeLoaded = "true";
      resolve();
    };
    script.addEventListener("load", settle, { once: true });
    script.addEventListener("error", settle, { once: true });
  });
  scriptLoads.set(id, loaded);
  document.head.appendChild(script);
  return loaded;
}

function track(config, name, params = {}, { xConversion = false } = {}) {
  if (config.ga4 && window.gtag) window.gtag("event", name, params);
  if (config.meta && window.fbq) window.fbq("trackCustom", name, params);
  // X Ads custom events require an event ID issued by X Ads Manager. Never
  // reuse the signup conversion ID for page views; doing so would count every
  // page view as a signup and double-count real submissions.
  if (xConversion && config.x && config.xEventId && window.twq)
    window.twq("event", config.xEventId, params);
}

export function ConversionTracking({ config, eventName = "waitlist_view" }) {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!config) {
      window.__WAITLYZE_TRACKING_READY__ = Promise.resolve();
      return;
    }
    const ga4 = ID.test(String(config.ga4 || "")) ? String(config.ga4) : "";
    const meta = ID.test(String(config.meta || "")) ? String(config.meta) : "";
    const x = ID.test(String(config.x || "")) ? String(config.x) : "";
    const xEventId = ID.test(String(config.xEventId || "")) ? String(config.xEventId) : "";
    const safe = { ga4, meta, x, xEventId };
    window.__WAITLYZE_TRACKING__ = safe;
    const scripts = [];
    if (ga4) {
      window.dataLayer = window.dataLayer || [];
      window.gtag =
        window.gtag ||
        function gtag() {
          window.dataLayer.push(arguments);
        };
      window.gtag("js", new Date());
      window.gtag("config", ga4, { send_page_view: false });
      scripts.push(
        loadScript(
          `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4)}`,
          "wl-ga4",
        ),
      );
    }
    if (meta) {
      window.fbq =
        window.fbq ||
        function fbq() {
          if (window.fbq.callMethod) window.fbq.callMethod.apply(window.fbq, arguments);
          else window.fbq.queue.push(arguments);
        };
      window.fbq.push = window.fbq;
      window.fbq.loaded = true;
      window.fbq.version = "2.0";
      window.fbq.queue = [];
      window.fbq("init", meta);
      scripts.push(loadScript("https://connect.facebook.net/en_US/fbevents.js", "wl-meta"));
    }
    if (x) {
      window.twq =
        window.twq ||
        function twq() {
          if (window.twq.exe) window.twq.exe.apply(window.twq, arguments);
          else window.twq.queue.push(arguments);
        };
      window.twq.version = "1.1";
      window.twq.queue = [];
      window.twq("config", x);
      scripts.push(loadScript("https://static.ads-twitter.com/uwt.js", "wl-x"));
    }
    track(safe, eventName);
    window.__WAITLYZE_TRACKING_READY__ = Promise.all(scripts);
  }, [config, eventName]);
  return null;
}

export async function waitForConversionTracking(timeoutMs = 750) {
  if (typeof window === "undefined" || !window.__WAITLYZE_TRACKING_READY__) return;
  await Promise.race([
    window.__WAITLYZE_TRACKING_READY__,
    new Promise((resolve) => window.setTimeout(resolve, timeoutMs)),
  ]);
}

export function trackConversionEvent(eventName, params = {}) {
  if (typeof window === "undefined") return;
  const config = window.__WAITLYZE_TRACKING__;
  if (config) track(config, eventName, params, { xConversion: true });
}
