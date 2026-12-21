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
