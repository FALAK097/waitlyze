// Explicit source tags win over referrers. Exact hosts (and their subdomains)
// avoid classifying lookalikes such as chatgpt.com.example.org as AI traffic.
const SOURCES = [
  ["chatgpt", ["chatgpt.com", "chat.openai.com", "openai"]],
  ["perplexity", ["perplexity.ai"]],
  ["claude", ["claude.ai"]],
  ["gemini", ["gemini.google.com"]],
  ["copilot", ["copilot.microsoft.com"]],
];

export function getAiSource(utmSource, referrerDomain) {
  const tag = typeof utmSource === "string" ? utmSource.trim().toLowerCase() : "";
  const host = typeof referrerDomain === "string" ? referrerDomain.toLowerCase() : "";
  for (const [source, domains] of SOURCES) {
    if (tag === source || domains.includes(tag)) return source;
  }
  // Preserve explicit attribution from other campaigns instead of overwriting it.
  if (tag) return undefined;
  for (const [source, domains] of SOURCES) {
    if (
      domains.some(
        (domain) => domain.includes(".") && (host === domain || host.endsWith(`.${domain}`)),
      )
    ) {
      return source;
    }
  }
  return undefined;
}
