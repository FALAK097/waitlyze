import { parse } from "parse5";

import { SITE_SUPPORT_EMAIL } from "@/lib/site-metadata";

const SKIPPED_TAGS = new Set(["style", "script", "head", "title"]);
const BLOCK_TAGS = new Set(["p", "div", "h1", "h2", "h3", "h4", "h5", "h6", "li", "tr"]);

function extractTextFromHtml(root) {
  const parts = [];
  function walk(node) {
    if (!node) return;
    if (node.tagName && SKIPPED_TAGS.has(node.tagName)) return;
    if (node.tagName === "br") {
      parts.push("\n");
      return;
    }
    const isBlock = Boolean(node.tagName && BLOCK_TAGS.has(node.tagName));
    if (isBlock) parts.push("\n");
    if (typeof node.value === "string") {
      parts.push(node.value);
    }
    for (const child of node.childNodes || []) walk(child);
    if (isBlock) parts.push("\n");
  }
  walk(root);
  return parts
    .join("")
    .split(/\r?\n/)
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}

function collectNodeText(node) {
  if (!node) return "";
  if (typeof node.value === "string") return node.value;
  return (node.childNodes || []).map(collectNodeText).join("");
}

const CLOSING_DELIMITERS = { ")": "(", "]": "[", "}": "{" };

function cleanExtractedUrl(raw) {
  let url = String(raw || "");
  while (url.length > 0) {
    const stripped = url.replace(/[.,;:!?'"\u2019\u201d]+$/, "");
    if (stripped.length !== url.length) {
      url = stripped;
      continue;
    }
    const last = url[url.length - 1];
    const opener = CLOSING_DELIMITERS[last];
    if (opener) {
      const openCount = url.split(opener).length - 1;
      const closeCount = url.split(last).length - 1;
      if (closeCount > openCount) {
        url = url.slice(0, -1);
        continue;
      }
    }
    break;
  }
  return url;
}

const DEFAULT_FOOTER =
  "You’re receiving this email because of activity on your Waitlyze workspace.";
const STRUCTURED_PARTS = new Set([
  "heading",
  "paragraph",
  "details",
  "cta",
  "steps",
  "features",
  "fixes",
  "body-paragraph",
  "badge",
]);
const MAX_ARRAY_ITEMS = 100;
const INVISIBLE_PREVIEW_CHARS = /(?:[\u200B-\u200F\u2060\uFEFF\u00AD\u00A0]|\u034F)+/g;

function getAttr(node, name) {
  return node?.attrs?.find((attr) => attr.name === name)?.value ?? "";
}

function cleanText(value) {
  return String(value || "")
    .replace(/\r?\n+/g, " ")
    .replace(/[ \t]+/g, " ")
    .trim();
}

function cleanSingleLine(value) {
  return String(value || "")
    .replace(/[\r\n]+/g, " ")
    .replace(/[ \t]+/g, " ")
    .trim();
}

function safeHttpUrl(raw) {
  const value = String(raw || "").trim();
  if (!/^https?:\/\//i.test(value)) return "";
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "";
    return value;
  } catch {
    return "";
  }
}

function findAllByPart(root, part) {
  const results = [];
  function walk(node) {
    if (!node || (node.tagName && SKIPPED_TAGS.has(node.tagName))) return;
    if (getAttr(node, "data-email-part") === part) results.push(node);
    for (const child of node.childNodes || []) walk(child);
  }
  walk(root);
  return results;
}

function findFirstByPart(root, part) {
  return findAllByPart(root, part)[0] || null;
}

function hasStructuredPart(root) {
  let found = false;
  function walk(node) {
    if (found || !node || (node.tagName && SKIPPED_TAGS.has(node.tagName))) return;
    if (STRUCTURED_PARTS.has(getAttr(node, "data-email-part"))) {
      found = true;
      return;
    }
    for (const child of node.childNodes || []) walk(child);
  }
  walk(root);
  return found;
}

function extractPreviewNodeText(root) {
  let preview = "";
  function walk(node) {
    if (preview || !node || (node.tagName && SKIPPED_TAGS.has(node.tagName))) return;
    if (
      getAttr(node, "id") === "__react-email-preview" ||
      getAttr(node, "data-skip-in-text") === "true"
    ) {
      const raw = collectNodeText(node).replace(INVISIBLE_PREVIEW_CHARS, " ");
      const cleaned = cleanText(raw);
      if (cleaned) {
        preview = cleaned;
        return;
      }
    }
    for (const child of node.childNodes || []) walk(child);
  }
  walk(root);
  return preview;
}

function isFooterOrSkippedNode(node) {
  const part = getAttr(node, "data-email-part");
  return (
    part === "brand-header" ||
    part === "footer" ||
    part === "brand-footer" ||
    getAttr(node, "data-skip-in-text") === "true" ||
    getAttr(node, "id") === "__react-email-preview"
  );
}

function isInsideFooterOrSkipped(ancestors) {
  return ancestors.some(isFooterOrSkippedNode);
}

function normalizeTitleWithPeriod(raw) {
  const title = cleanText(raw);
  if (!title) return "";
  return /[.!?]$/.test(title) ? `${title} ` : `${title}. `;
}

function truncatePreview(value, fallback) {
  const text = cleanText(value);
  if (!text) return cleanSingleLine(fallback);
  if (text.length <= 140) return text;
  return `${text.slice(0, 137).trimEnd()}...`;
}

function isRootWaitlyzeUrl(url) {
  try {
    const parsed = new URL(url);
    return (
      (parsed.hostname === "waitlyze.com" || parsed.hostname === "www.waitlyze.com") &&
      (parsed.pathname === "" || parsed.pathname === "/") &&
      !parsed.search &&
      !parsed.hash
    );
  } catch {
    return false;
  }
}

function stripLeadingUrlsFromLine(line, ctaUrl) {
  if (!ctaUrl) return false;
  const trimmed = cleanText(line);
  if (trimmed === ctaUrl) return true;
  return /^[^:]{1,80}:\s*https?:\/\/\S+$/i.test(trimmed) && trimmed.includes(ctaUrl);
}

const FALLBACK_BLOCK_TAGS = new Set([
  "p",
  "div",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "blockquote",
  "pre",
  "section",
  "article",
  "header",
  "footer",
  "hr",
  "ul",
  "ol",
  "table",
  "dt",
  "dd",
]);
const TABLE_LAYOUT_BLOCKS = new Set([
  "table",
  "ul",
  "ol",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "section",
  "article",
]);

function collectAnchors(node) {
  const anchors = [];
  function walk(current) {
    if (!current) return;
    if (current.tagName === "a") anchors.push(current);
    for (const child of current.childNodes || []) walk(child);
  }
  walk(node);
  return anchors;
}

function isLegacyChromeLine(line) {
  const lower = line.toLowerCase();
  return (
    lower === "waitlyze" ||
    lower === "waitlyze." ||
    lower === "waitlyze · build an audience before you launch."
  );
}

function isStandaloneCtaBlock(node, ctaUrl, ctaLabel) {
  if (!ctaUrl) return false;
  const anchors = collectAnchors(node);
  if (anchors.length !== 1 || safeHttpUrl(getAttr(anchors[0], "href")) !== ctaUrl) {
    return false;
  }
  const text = cleanText(collectNodeText(node));
  return text === ctaLabel || text === ctaUrl;
}

function hasFollowingInlineText(parent, index) {
  const siblings = parent?.childNodes || [];
  for (let i = index + 1; i < siblings.length; i++) {
    const sibling = siblings[i];
    if (sibling.tagName === "br" || FALLBACK_BLOCK_TAGS.has(sibling.tagName)) break;
    if (sibling.tagName === "tr" || sibling.tagName === "td" || sibling.tagName === "th") break;
    if (cleanText(collectNodeText(sibling))) return true;
  }
  return false;
}

function getDirectCellElements(trNode) {
  return (trNode.childNodes || []).filter(
    (child) => child.tagName === "td" || child.tagName === "th",
  );
}

function cellHasNestedLayoutBlocks(cellNode) {
  let layoutFound = false;
  let blockCount = 0;
  function walk(current) {
    if (!current || layoutFound) return;
    if (current.tagName && TABLE_LAYOUT_BLOCKS.has(current.tagName)) {
      layoutFound = true;
      return;
    }
    if (current.tagName === "p" || current.tagName === "div") blockCount++;
    for (const child of current.childNodes || []) walk(child);
  }
  walk(cellNode);
  return layoutFound || blockCount > 1;
}

function isDataTableRow(trNode) {
  const cells = getDirectCellElements(trNode);
  if (cells.length < 2) return false;
  const nonEmpty = cells.filter((cell) => cleanText(collectNodeText(cell)).length > 0);
  if (nonEmpty.length < 2) return false;
  return !cells.some(cellHasNestedLayoutBlocks);
}

function extractFallbackStructured(parsedHtml, text, cleanSubject, footerFromHtml) {
  let heading = "";
  let headingNode = null;
  const candidateLinks = [];

  if (parsedHtml) {
    function walkMeta(node, ancestors) {
      if (!node || (node.tagName && SKIPPED_TAGS.has(node.tagName))) return;
      const nextAncestors = node.tagName ? [...ancestors, node] : ancestors;
      if (node.tagName === "h1" && !headingNode && !isInsideFooterOrSkipped(nextAncestors)) {
        headingNode = node;
        heading = cleanText(collectNodeText(node));
      }
      if (node.tagName === "a" && !isInsideFooterOrSkipped(nextAncestors)) {
        const url = safeHttpUrl(getAttr(node, "href"));
        const label = cleanText(collectNodeText(node));
        if (url) candidateLinks.push({ url, label });
      }
      for (const child of node.childNodes || []) walkMeta(child, nextAncestors);
    }
    walkMeta(parsedHtml, []);
  }

  const chosenLink =
    candidateLinks.find((entry) => !isRootWaitlyzeUrl(entry.url)) || candidateLinks[0] || null;
  const ctaUrl = chosenLink?.url || "";
  const ctaLabel = chosenLink ? chosenLink.label || "Open in Waitlyze" : "";

  const lines = [];
  let current = [];
  let pendingPrefix = "";

  function pushLine(rawLine, prefix = "") {
    const line = cleanText(rawLine);
    if (!line || line === "---") return;
    if (stripLeadingUrlsFromLine(line, ctaUrl)) return;
    if (isLegacyChromeLine(line)) return;
    if (heading && line === heading) return;
    lines.push(`${prefix}${line}`);
  }

  function flush() {
    if (current.length === 0) return;
    const raw = current.join("");
    current = [];
    const line = cleanText(raw);
    if (!line || line === "---") return;
    if (stripLeadingUrlsFromLine(line, ctaUrl)) return;
    if (isLegacyChromeLine(line)) return;
    if (heading && line === heading) return;
    const prefix = pendingPrefix;
    pendingPrefix = "";
    lines.push(`${prefix}${line}`);
  }

  if (parsedHtml) {
    function walkBody(node, listContext, parent, siblingIndex) {
      if (
        !node ||
        (node.tagName && SKIPPED_TAGS.has(node.tagName)) ||
        isFooterOrSkippedNode(node) ||
        node === headingNode
      ) {
        return;
      }
      if (node.tagName === "br") {
        flush();
        return;
      }
      if (node.tagName === "a") {
        if (
          isStandaloneCtaBlock(node, ctaUrl, ctaLabel) &&
          !cleanText(current.join("")) &&
          !hasFollowingInlineText(parent, siblingIndex)
        ) {
          return;
        }
        const children = node.childNodes || [];
        for (let i = 0; i < children.length; i++) walkBody(children[i], listContext, node, i);
        return;
      }
      if (node.tagName === "tr" && isDataTableRow(node)) {
        flush();
        const cells = getDirectCellElements(node)
          .filter((cell) => !isStandaloneCtaBlock(cell, ctaUrl, ctaLabel))
          .map((cell) => cleanText(collectNodeText(cell)))
          .filter(Boolean);
        if (cells.length > 0) {
          const rowText = cells.length === 2 ? `${cells[0]}: ${cells[1]}` : cells.join(" · ");
          pushLine(rowText, pendingPrefix);
          pendingPrefix = "";
        }
        return;
      }
      if (node.tagName === "ul" || node.tagName === "ol") {
        flush();
        const nextList = { ordered: node.tagName === "ol", index: 0 };
        const children = node.childNodes || [];
        for (let i = 0; i < children.length; i++) walkBody(children[i], nextList, node, i);
        flush();
        return;
      }
      if (node.tagName === "li") {
        flush();
        if (isStandaloneCtaBlock(node, ctaUrl, ctaLabel)) return;
        const prefix = listContext?.ordered ? `${++listContext.index}. ` : "• ";
        const savedPrefix = pendingPrefix;
        pendingPrefix = prefix;
        const children = node.childNodes || [];
        for (let i = 0; i < children.length; i++) walkBody(children[i], null, node, i);
        flush();
        pendingPrefix = savedPrefix;
        return;
      }
      if (node.tagName && FALLBACK_BLOCK_TAGS.has(node.tagName)) {
        if (
          node.tagName !== "table" &&
          node.tagName !== "ul" &&
          node.tagName !== "ol" &&
          isStandaloneCtaBlock(node, ctaUrl, ctaLabel)
        ) {
          flush();
          return;
        }
        flush();
        const children = node.childNodes || [];
        for (let i = 0; i < children.length; i++) walkBody(children[i], null, node, i);
        flush();
        return;
      }
      if (typeof node.value === "string") {
        current.push(node.value);
        return;
      }
      const children = node.childNodes || [];
      for (let i = 0; i < children.length; i++) walkBody(children[i], listContext, node, i);
    }
    walkBody(parsedHtml, null, null, 0);
    flush();
  }

  const paragraphs = lines.map((line) => ({ text: line }));

  if (paragraphs.length === 0 && typeof text === "string" && text.trim()) {
    for (const rawLine of text.split(/\r?\n/)) {
      const line = cleanText(rawLine);
      if (!line) continue;
      if (line === "---") continue;
      if (heading && line === heading) continue;
      if (!heading && line === cleanSubject) continue;
      if (stripLeadingUrlsFromLine(line, ctaUrl)) continue;
      if (isLegacyChromeLine(line)) continue;
      paragraphs.push({ text: line });
    }
  }

  const resolvedHeading = heading || cleanSubject;
  const htmlPreview = parsedHtml ? extractPreviewNodeText(parsedHtml) : "";
  const preview = htmlPreview
    ? truncatePreview(htmlPreview, cleanSubject)
    : truncatePreview(paragraphs[0]?.text, cleanSubject);

  return {
    preview,
    badge: "",
    heading: resolvedHeading,
    paragraphs: paragraphs.slice(0, MAX_ARRAY_ITEMS),
    details: [],
    bodyParagraphs: [],
    ctaUrl,
    ctaLabel,
    stepsTitle: "",
    steps: [],
    features: [],
    fixes: [],
    note: "",
    fallbackUrl: ctaUrl,
    footer: footerFromHtml || DEFAULT_FOOTER,
  };
}

export function platformEmailVariables({ subject, text, html, replyTo }) {
  const cleanSubject = cleanSingleLine(subject);
  const parsedHtml = html ? parse(html) : null;
  const footerNode = parsedHtml ? findFirstByPart(parsedHtml, "footer") : null;
  const footerFromHtml = footerNode ? cleanText(collectNodeText(footerNode)) : "";
  const resolvedText =
    typeof text === "string" && text.trim()
      ? text.trim()
      : parsedHtml
        ? extractTextFromHtml(parsedHtml)
        : "";

  let extracted;
  if (parsedHtml && hasStructuredPart(parsedHtml)) {
    const badgeNode = findFirstByPart(parsedHtml, "badge");
    const badge = badgeNode ? cleanText(collectNodeText(badgeNode)).replace(/^[●•\s]+/, "") : "";

    const headingNode = findFirstByPart(parsedHtml, "heading");
    const heading = headingNode
      ? cleanText(collectNodeText(headingNode)) || cleanSubject
      : cleanSubject;

    const paragraphs = findAllByPart(parsedHtml, "paragraph")
      .map((node) => ({ text: cleanText(collectNodeText(node)) }))
      .filter((item) => item.text)
      .slice(0, MAX_ARRAY_ITEMS);

    const details = findAllByPart(parsedHtml, "detail-row")
      .map((node) => {
        const labelNode = findFirstByPart(node, "detail-label");
        const valueNode = findFirstByPart(node, "detail-value");
        return {
          label: cleanText(collectNodeText(labelNode)),
          value: cleanText(collectNodeText(valueNode)),
        };
      })
      .filter((item) => item.label || item.value)
      .slice(0, MAX_ARRAY_ITEMS);

    const bodyParagraphs = [];
    for (const node of findAllByPart(parsedHtml, "body-paragraph")) {
      const raw = collectNodeText(node);
      for (const chunk of raw.split(/\r?\n/)) {
        const cleaned = cleanText(chunk);
        if (cleaned) bodyParagraphs.push({ text: cleaned });
      }
    }

    const ctaNode = findFirstByPart(parsedHtml, "cta");
    const ctaUrl = ctaNode ? safeHttpUrl(getAttr(ctaNode, "href")) : "";
    const ctaLabel = ctaUrl ? cleanText(collectNodeText(ctaNode)) || "Open in Waitlyze" : "";

    const stepsSection = findFirstByPart(parsedHtml, "steps");
    const stepsTitleNode = stepsSection ? findFirstByPart(stepsSection, "steps-title") : null;
    const steps = stepsSection
      ? findAllByPart(stepsSection, "step-item")
          .map((node, index) => {
            const numberNode = findFirstByPart(node, "step-number");
            const titleNode = findFirstByPart(node, "step-title");
            const descriptionNode = findFirstByPart(node, "step-description");
            return {
              number: cleanText(collectNodeText(numberNode)) || String(index + 1).padStart(2, "0"),
              title: cleanText(collectNodeText(titleNode)),
              description: cleanText(collectNodeText(descriptionNode)),
            };
          })
          .filter((item) => item.title || item.description)
          .slice(0, MAX_ARRAY_ITEMS)
      : [];
    const stepsTitle =
      steps.length > 0
        ? (stepsTitleNode
            ? cleanText(collectNodeText(stepsTitleNode))
            : "A good place to start"
          ).toUpperCase()
        : "";

    const features = findAllByPart(parsedHtml, "feature-item")
      .map((node) => {
        const titleNode = findFirstByPart(node, "feature-title");
        const descriptionNode = findFirstByPart(node, "feature-description");
        return {
          title: normalizeTitleWithPeriod(collectNodeText(titleNode)),
          description: cleanText(collectNodeText(descriptionNode)),
        };
      })
      .filter((item) => item.title || item.description)
      .slice(0, MAX_ARRAY_ITEMS);

    const fixes = findAllByPart(parsedHtml, "fix-item")
      .map((node) => {
        const titleNode = findFirstByPart(node, "fix-title");
        const descriptionNode = findFirstByPart(node, "fix-description");
        return {
          title: normalizeTitleWithPeriod(collectNodeText(titleNode)),
          description: cleanText(collectNodeText(descriptionNode)),
        };
      })
      .filter((item) => item.title || item.description)
      .slice(0, MAX_ARRAY_ITEMS);

    const noteParts = findAllByPart(parsedHtml, "note")
      .map((node) => cleanText(collectNodeText(node)))
      .filter(Boolean);
    const note = noteParts.join(" ");

    const fallbackUrlNode = findFirstByPart(parsedHtml, "fallback-url");
    const fallbackUrl = fallbackUrlNode ? safeHttpUrl(getAttr(fallbackUrlNode, "href")) : "";

    const htmlPreview = extractPreviewNodeText(parsedHtml);
    const preview = htmlPreview
      ? truncatePreview(htmlPreview, cleanSubject)
      : truncatePreview(paragraphs[0]?.text || bodyParagraphs[0]?.text, cleanSubject);

    extracted = {
      preview,
      badge,
      heading,
      paragraphs,
      details,
      bodyParagraphs: bodyParagraphs.slice(0, MAX_ARRAY_ITEMS),
      ctaUrl,
      ctaLabel,
      stepsTitle,
      steps,
      features,
      fixes,
      note,
      fallbackUrl,
      footer: footerFromHtml || DEFAULT_FOOTER,
    };
  } else {
    extracted = extractFallbackStructured(parsedHtml, text, cleanSubject, footerFromHtml);
  }

  const hasContent =
    extracted.paragraphs.length > 0 ||
    extracted.details.length > 0 ||
    extracted.bodyParagraphs.length > 0 ||
    extracted.steps.length > 0 ||
    extracted.features.length > 0 ||
    extracted.fixes.length > 0 ||
    Boolean(extracted.note);
  if (!hasContent && !resolvedText) {
    throw Object.assign(new Error("Platform email requires plain-text content."), {
      code: "PLATFORM_EMAIL_TEXT_REQUIRED",
    });
  }

  return {
    subject: cleanSubject,
    replyTo: replyTo || SITE_SUPPORT_EMAIL,
    preview: extracted.preview,
    badge: extracted.badge,
    heading: extracted.heading,
    hasParagraphs: extracted.paragraphs.length > 0 ? "1" : "",
    paragraphs: extracted.paragraphs,
    hasDetails: extracted.details.length > 0 ? "1" : "",
    details: extracted.details,
    hasBodyParagraphs: extracted.bodyParagraphs.length > 0 ? "1" : "",
    bodyParagraphs: extracted.bodyParagraphs,
    ctaUrl: extracted.ctaUrl,
    ctaLabel: extracted.ctaLabel,
    hasSteps: extracted.steps.length > 0 ? "1" : "",
    stepsTitle: extracted.stepsTitle,
    steps: extracted.steps,
    hasFeatures: extracted.features.length > 0 ? "1" : "",
    features: extracted.features,
    hasFixes: extracted.fixes.length > 0 ? "1" : "",
    fixes: extracted.fixes,
    note: extracted.note,
    fallbackUrl: extracted.fallbackUrl,
    footer: extracted.footer,
  };
}

export function platformMessageVariables({ subject, text, html, replyTo }) {
  const paragraphs = [];
  const links = [];
  const seen = new Set();
  function link(url, label) {
    if (!/^https?:\/\//i.test(url)) return;
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return;
    } catch {
      return;
    }
    if (seen.has(url)) return;
    seen.add(url);
    links.push({ url, label: String(label || "Open in Waitlyze").trim() });
  }
  function visit(node) {
    if (!node || (node.tagName && SKIPPED_TAGS.has(node.tagName))) return;
    if (node.tagName === "a") {
      const url = node.attrs?.find((a) => a.name === "href")?.value;
      const label = collectNodeText(node);
      if (url) link(url, label);
    }
    for (const child of node.childNodes || []) visit(child);
  }
  const parsedHtml = html ? parse(html) : null;
  if (parsedHtml) visit(parsedHtml);
  const resolvedText =
    typeof text === "string" && text.trim()
      ? text
      : parsedHtml
        ? extractTextFromHtml(parsedHtml)
        : "";
  if (!resolvedText) {
    throw Object.assign(new Error("Platform email requires plain-text content."), {
      code: "PLATFORM_EMAIL_TEXT_REQUIRED",
    });
  }
  for (const line of resolvedText
    .split(/\r?\n/)
    .map((v) => v.trim())
    .filter(Boolean)) {
    paragraphs.push({ text: line });
    for (const match of line.matchAll(/https?:\/\/[^\s<>]+/g))
      link(cleanExtractedUrl(match[0]), "Open in Waitlyze");
  }
  return {
    subject: String(subject).replace(/[\r\n]/g, " "),
    paragraphs,
    links,
    replyTo: replyTo || SITE_SUPPORT_EMAIL,
  };
}
