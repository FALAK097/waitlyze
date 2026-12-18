(() => {
  // Configuration
  const scriptOrigin = document.currentScript?.src
    ? new URL(document.currentScript.src).origin
    : "https://waitlyze.com";
  const BASE_URL = `${scriptOrigin}/forms`;
  const DEFAULT_HEIGHT = "380px";
  const MESSAGE_SOURCE = "waitlyze-embed";
  const MIN_HEIGHT = 120;
  const MAX_HEIGHT = 4000;
  let activeOverlayCleanup = null;
  let activeOverlayFrame = null;
  let activeOverlayCloseButton = null;

  function createIframe() {
    const iframe = document.createElement("iframe");
    iframe.title = "Waitlyze form";
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    iframe.style.width = "100%";
    iframe.style.border = "none";
    iframe.style.display = "block";
    iframe.style.maxWidth = "100%";
    iframe.style.background = "transparent";

    // Add security and permission attributes
    iframe.setAttribute("loading", "lazy");
    iframe.setAttribute("allow", "clipboard-write");
    iframe.setAttribute(
      "sandbox",
      "allow-same-origin allow-scripts allow-forms allow-popups"
    );

    return iframe;
  }

  function getQueryParameters() {
    const current = new URLSearchParams(window.location.search);
    const forwarded = new URLSearchParams();
    for (const key of ["r", "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"]) {
      const value = current.get(key);
      if (value && value.length <= 256) forwarded.set(key, value);
    }
    return forwarded.size ? `?${forwarded}` : "";
  }

  // The frame reports its own height so the embed never needs a manual size.
  // Only messages from this origin, and only from one of our own frames, are
  // accepted.
  function handleResize(event) {
    if (event.origin !== scriptOrigin) return;
    const message = event.data;
    if (!message || message.source !== MESSAGE_SOURCE) return;
    if (message.type === "ready" && activeOverlayFrame?.contentWindow === event.source) {
      activeOverlayFrame.contentWindow.postMessage(
        { source: MESSAGE_SOURCE, type: "overlay-init" },
        scriptOrigin,
      );
      return;
    }
    if (message.type === "close") {
      if (activeOverlayFrame?.contentWindow === event.source) activeOverlayCleanup?.();
      return;
    }
    if (message.type === "focus-boundary" && activeOverlayFrame?.contentWindow === event.source) {
      activeOverlayCloseButton?.focus();
      return;
    }
    if (message.type !== "resize") return;
    const height = Number(message.height);
    if (!Number.isFinite(height) || height <= 0) return;
    const next = Math.min(Math.max(Math.ceil(height), MIN_HEIGHT), MAX_HEIGHT);
    document.querySelectorAll("iframe[data-waitlyze-embed]").forEach((frame) => {
      if (frame.contentWindow !== event.source) return;
      frame.style.height = `${next}px`;
    });
  }

  const RADIUS_PX = {
    sharp: "0px",
    soft: "6px",
    round: "12px",
    pill: "9999px",
  };
  const OVERFLOW_PROPS = [
    "overflow",
    "overflow-x",
    "overflow-y",
    "overflow-inline",
    "overflow-block",
  ];

  function extractRawOverflowDecls(styleText) {
    if (!styleText) return [];
    const decls = [];
    let start = 0;
    let quote = null;
    let depth = 0;
    for (let i = 0; i <= styleText.length; i += 1) {
      const ch = styleText[i];
      if (i < styleText.length) {
        if (quote) {
          if (ch === "\\" && i + 1 < styleText.length) i += 1;
          else if (ch === quote) quote = null;
          continue;
        }
        if (ch === '"' || ch === "'") {
          quote = ch;
          continue;
        }
        if (ch === "(") {
          depth += 1;
          continue;
        }
        if (ch === ")") {
          depth = Math.max(0, depth - 1);
          continue;
        }
        if (ch !== ";" || depth > 0) continue;
      }
      const decl = styleText.slice(start, i).trim();
      start = i + 1;
      if (!decl) continue;
      const colon = decl.indexOf(":");
      if (colon <= 0) continue;
      const prop = decl.slice(0, colon).trim().toLowerCase();
      if (/^overflow(?:-(?:x|y|inline|block))?$/.test(prop)) decls.push(decl);
    }
    return decls;
  }

  function buildIframeForContainer(container, queryParams) {
    const keyId = container.getAttribute("data-key-id");
    const height = container.getAttribute("data-height");
    const theme = container.getAttribute("data-theme");
    const mode = container.getAttribute("data-mode");
    const iframe = createIframe();
    iframe.setAttribute("data-waitlyze-embed", "");

    const params = new URLSearchParams(queryParams ? queryParams.slice(1) : "");
    for (const attr of Array.from(container.attributes || [])) {
      if (attr.name.startsWith("data-prefill-") && attr.value) {
        const paramKey = attr.name.slice("data-prefill-".length);
        if (paramKey && attr.value.length <= 256) params.set(paramKey, attr.value);
      }
    }
    if (theme === "dark" || theme === "light") params.set("theme", theme);
    if (mode === "pill") params.set("compact", "1");
    const qs = params.size ? `?${params}` : "";

    iframe.src = `${BASE_URL}/${encodeURIComponent(keyId)}${qs}`;
    iframe.style.height = height || (mode === "pill" ? "128px" : DEFAULT_HEIGHT);
    return iframe;
  }

  function mountOverlayTrigger(container, mode, queryParams) {
    const keyId = container.getAttribute("data-key-id") || "";
    const defaultLabel = mode === "fab" ? "Give feedback" : "Open form";
    const buttonText = (container.getAttribute("data-button-text") || defaultLabel).slice(0, 40);
    const accentColor = /^#[0-9a-f]{6}$/i.test(container.getAttribute("data-accent-color") || "")
      ? container.getAttribute("data-accent-color")
      : "#c6fe1e";
    const textColor = /^#[0-9a-f]{6}$/i.test(container.getAttribute("data-button-text-color") || "")
      ? container.getAttribute("data-button-text-color")
      : "#00160d";
    const radius =
      RADIUS_PX[container.getAttribute("data-radius") || (mode === "fab" ? "pill" : "round")] ||
      "12px";

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.textContent = buttonText;
    trigger.setAttribute("data-waitlyze-trigger", mode);
    trigger.style.cssText =
      mode === "fab"
        ? `position:fixed;right:20px;bottom:20px;z-index:2147483640;display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:10px 18px;font:600 14px/1.2 system-ui,-apple-system,sans-serif;cursor:pointer;border:1px solid ${textColor};background:${accentColor};color:${textColor};border-radius:${radius};box-shadow:0 8px 24px rgba(0,0,0,0.16);`
        : `display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:10px 20px;font:600 14px/1.2 system-ui,-apple-system,sans-serif;cursor:pointer;border:1px solid ${textColor};background:${accentColor};color:${textColor};border-radius:${radius};`;

    const openOverlay = (event) => {
      const opener = event?.currentTarget || document.activeElement;
      event?.preventDefault();
      if (activeOverlayCleanup) activeOverlayCleanup({ restoreFocus: false });

      const backdrop = document.createElement("div");
      backdrop.setAttribute("data-waitlyze-overlay", mode);
      backdrop.setAttribute("role", "dialog");
      backdrop.setAttribute("aria-modal", "true");
      backdrop.setAttribute("aria-label", "Waitlyze form");
      backdrop.style.cssText =
        mode === "drawer"
          ? "position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,0.45);display:flex;justify-content:flex-end;"
          : "position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;padding:16px;";

      const panel = document.createElement("div");
      panel.style.cssText =
        mode === "drawer"
          ? "width:100%;max-width:440px;height:100%;background:#fff;padding:16px;overflow:auto;box-shadow:-12px 0 32px rgba(0,0,0,0.18);display:flex;flex-direction:column;gap:8px;"
          : `width:100%;max-width:460px;max-height:90vh;background:#fff;padding:16px;overflow:auto;border-radius:${radius === "9999px" ? "16px" : radius};box-shadow:0 20px 50px rgba(0,0,0,0.22);display:flex;flex-direction:column;gap:8px;`;

      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.textContent = "Close";
      closeBtn.setAttribute("aria-label", "Close form");
      closeBtn.style.cssText =
        "align-self:flex-end;border:1px solid #e5e7eb;background:#fff;color:#111827;border-radius:8px;padding:6px 12px;font:500 12px/1 system-ui,-apple-system,sans-serif;cursor:pointer;";

      const frame = buildIframeForContainer(container, queryParams);
      const previousInert = new Map();
      const SCROLL_LOCK_CSS =
        "overflow:hidden!important;overflow-x:hidden!important;overflow-y:hidden!important;overflow-inline:hidden!important;overflow-block:hidden!important;";
      const lockStyle = document.createElement("style");
      lockStyle.setAttribute("data-waitlyze-scroll-lock", "true");
      lockStyle.textContent = `html[data-waitlyze-scroll-locked="true"],body[data-waitlyze-scroll-locked="true"]{${SCROLL_LOCK_CSS}}`;
      (document.head || document.documentElement).appendChild(lockStyle);
      const isScrollLocked = (val) => val === "hidden" || val === "clip";
      const restoreScroll = [document.documentElement, document.body].map((element) => {
        element.setAttribute("data-waitlyze-scroll-locked", "true");
        const computed = window.getComputedStyle(element);
        let usedFallback = false;
        let prevAttr = null;
        let lockedAttr = null;
        let savedRawOverflow = [];
        let lockedProps = [];
        if (!isScrollLocked(computed.overflowX) || !isScrollLocked(computed.overflowY)) {
          usedFallback = true;
          prevAttr = element.getAttribute("style");
          savedRawOverflow = extractRawOverflowDecls(prevAttr);
          element.style.cssText = `${prevAttr ? `${prevAttr};` : ""}${SCROLL_LOCK_CSS}`;
          lockedAttr = element.getAttribute("style");
          lockedProps = OVERFLOW_PROPS.map((prop) => [
            prop,
            element.style.getPropertyValue(prop),
            element.style.getPropertyPriority(prop),
          ]);
        }
        return () => {
          element.removeAttribute("data-waitlyze-scroll-locked");
          if (!usedFallback) return;
          if (element.getAttribute("style") === lockedAttr) {
            if (prevAttr === null) element.removeAttribute("style");
            else element.setAttribute("style", prevAttr);
            return;
          }
          const overflowUntouched = lockedProps.every(
            ([prop, val, prio]) =>
              element.style.getPropertyValue(prop) === val &&
              element.style.getPropertyPriority(prop) === prio,
          );
          if (overflowUntouched) {
            for (const prop of OVERFLOW_PROPS) element.style.removeProperty(prop);
            if (savedRawOverflow.length > 0) {
              const rest = (element.getAttribute("style") || "").trim().replace(/;+$/, "");
              element.setAttribute(
                "style",
                `${rest ? `${rest};` : ""}${savedRawOverflow.join(";")}`,
              );
            } else if (!(element.getAttribute("style") || "").trim() && prevAttr === null) {
              element.removeAttribute("style");
            }
          } else {
            for (const [prop, val, prio] of lockedProps) {
              if (
                element.style.getPropertyValue(prop) === val &&
                element.style.getPropertyPriority(prop) === prio
              ) {
                element.style.removeProperty(prop);
              }
            }
          }
        };
      });
      let closed = false;
      const focusFrame = () => frame.focus();
      const closeOverlay = ({ restoreFocus = true } = {}) => {
        if (closed) return;
        closed = true;
        document.removeEventListener("keydown", onKeyDown);
        for (const [element, wasInert] of previousInert) element.inert = wasInert;
        backdrop.remove();
        for (const restore of restoreScroll) restore();
        lockStyle.remove();
        if (activeOverlayCleanup === cleanup) {
          activeOverlayCleanup = null;
          activeOverlayFrame = null;
          activeOverlayCloseButton = null;
        }
        if (restoreFocus) (opener?.isConnected ? opener : trigger).focus();
      };
      const onKeyDown = (event) => {
        if (event.key === "Escape") {
          closeOverlay();
          return;
        }
        if (event.key === "Tab" && document.activeElement === closeBtn) {
          event.preventDefault();
          frame.contentWindow.postMessage(
            { source: MESSAGE_SOURCE, type: event.shiftKey ? "focus-last" : "focus-first" },
            scriptOrigin,
          );
          focusFrame();
        }
      };
      const cleanup = (options) => closeOverlay(options);
      closeBtn.addEventListener("click", closeOverlay);
      backdrop.addEventListener("click", (event) => {
        if (event.target === backdrop) closeOverlay();
      });
      document.addEventListener("keydown", onKeyDown);
      for (const element of document.body.children) {
        if (element === backdrop) continue;
        previousInert.set(element, element.inert);
        element.inert = true;
      }
      activeOverlayCleanup = cleanup;
      activeOverlayFrame = frame;
      activeOverlayCloseButton = closeBtn;
      panel.append(closeBtn, frame);
      backdrop.append(panel);
      document.body.append(backdrop);
      closeBtn.focus();
    };

    trigger.addEventListener("click", openOverlay);

    const selector = container.getAttribute("data-trigger-selector")?.trim();
    if (selector) {
      try {
        const targets = document.querySelectorAll(selector);
        for (const target of targets) {
          target.addEventListener("click", openOverlay);
          target.setAttribute("aria-haspopup", "dialog");
        }
        if (targets.length) trigger.hidden = true;
      } catch {
        // Invalid host selectors fall back to the built-in trigger.
      }
    }
    if (trigger.hidden) trigger.style.display = "none";

    const triggerRule = (container.getAttribute("data-trigger") || "").trim().toLowerCase();
    if (triggerRule) {
      const seenKey = `waitlyze:trigger:${keyId}:${triggerRule}`;
      let alreadyTriggered = false;
      try {
        alreadyTriggered = sessionStorage.getItem(seenKey) === "1";
      } catch {
        alreadyTriggered = false;
      }
      const fireOnce = () => {
        if (activeOverlayCleanup || !container.isConnected) return;
        try {
          if (sessionStorage.getItem(seenKey) === "1") return;
          sessionStorage.setItem(seenKey, "1");
        } catch {
          // Ignore storage restrictions
        }
        openOverlay();
      };
      if (!alreadyTriggered) {
        if (triggerRule.startsWith("delay:")) {
          const secs = Number.parseFloat(triggerRule.slice(6));
          if (Number.isFinite(secs) && secs >= 0) {
            setTimeout(fireOnce, Math.min(secs, 120) * 1000);
          }
        } else if (triggerRule.startsWith("scroll:")) {
          const pct = Number.parseFloat(triggerRule.slice(7));
          if (Number.isFinite(pct) && pct > 0 && pct <= 100) {
            const onScroll = () => {
              const docHeight =
                document.documentElement.scrollHeight - document.documentElement.clientHeight;
              if (docHeight <= 0) return;
              const currentPct = (window.scrollY / docHeight) * 100;
              if (currentPct >= pct) {
                window.removeEventListener("scroll", onScroll);
                fireOnce();
              }
            };
            window.addEventListener("scroll", onScroll, { passive: true });
          }
        } else if (triggerRule === "exit") {
          const onMouseOut = (event) => {
            if (!event.relatedTarget && event.clientY <= 4) {
              document.removeEventListener("mouseout", onMouseOut);
              fireOnce();
            }
          };
          document.addEventListener("mouseout", onMouseOut);
        }
      }
    }

    container.setAttribute("data-waitlyze-initialized", "true");
    container.replaceChildren(trigger);
  }

  function wrapForm(target, options = {}) {
    const form =
      typeof target === "string" ? document.querySelector(target) : target;
    const keyId = options.keyId || form?.getAttribute?.("data-waitlyze-key-id");
    if (!form || !keyId || form.getAttribute("data-waitlyze-wrapped") === "true") {
      return;
    }
    form.setAttribute("data-waitlyze-wrapped", "true");
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const fd = new FormData(form);
      const email = String(fd.get("email") || "").trim();
      const phone = String(fd.get("phone") || "").trim();
      const marketingConsent =
        fd.get("marketingConsent") === "on" || fd.get("marketingConsent") === "true";
      const customFields = [];
      for (const [key, val] of fd.entries()) {
        if (["email", "phone", "marketingConsent"].includes(key)) continue;
        customFields.push({ id: key, value: String(val) });
      }
      let hypeSession = "embed-anyform";
      try {
        hypeSession = localStorage.getItem("hypeSession") || crypto.randomUUID();
        localStorage.setItem("hypeSession", hypeSession);
      } catch {
        // Ignore storage errors
      }
      const search = new URLSearchParams(window.location.search);
      const referralId = search.get("r") || undefined;
      try {
        const res = await fetch(`${scriptOrigin}/api/v1/sign_up`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            waitListId: keyId,
            hypeSession,
            ...(email ? { email } : {}),
            ...(phone ? { phone } : {}),
            marketingConsent,
            ...(customFields.length > 0 ? { customFields } : {}),
            ...(referralId ? { referralId } : {}),
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.message || "Submission failed.");
        form.reset();
        if (typeof options.onSuccess === "function") options.onSuccess(data, form);
      } catch (err) {
        if (typeof options.onError === "function") options.onError(err, form);
      }
    });
  }

  function initializeWidget() {
    const queryParams = getQueryParameters();

    document.querySelectorAll(".waitlyze-widget").forEach((container) => {
      const keyId = container.getAttribute("data-key-id");
      if (
        !keyId ||
        container.getAttribute("data-waitlyze-initialized") === "true" ||
        container.querySelector("iframe[data-waitlyze-embed]")
      ) {
        return;
      }

      const mode = container.getAttribute("data-mode") || "inline";
      if (mode === "modal" || mode === "drawer" || mode === "fab") {
        mountOverlayTrigger(container, mode, queryParams);
        return;
      }

      const iframeClone = buildIframeForContainer(container, queryParams);
      container.setAttribute("data-waitlyze-initialized", "true");
      container.replaceChildren(iframeClone);
    });
  }

  window.WaitlyzeEmbed = { init: initializeWidget, wrapForm };
  window.addEventListener("message", handleResize);

  function startObserver() {
    if (typeof MutationObserver === "undefined" || !document.body) return;
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (
            node.nodeType === 1 &&
            (node.matches?.(".waitlyze-widget") || node.querySelector?.(".waitlyze-widget"))
          ) {
            initializeWidget();
            return;
          }
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  // Initialize when DOM is loaded
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      initializeWidget();
      startObserver();
    });
  } else {
    initializeWidget();
    startObserver();
  }
})();
