import { SITE_URL } from "@/lib/site-metadata";

// Private app surfaces and machine endpoints stay out of every index.
const PRIVATE_PATHS = [
  "/api/",
  "/dashboard",
  "/projects",
  "/waitlists",
  "/waitlist",
  "/overview",
  "/settings",
  "/api-keys",
  "/accept-invitation/",
  "/verify/",
  "/unsubscribe/",
  "/forms/",
  "/domain",
];

// 1. Search + AI Answer bots: live retrieval agents that cite and link sources in answers.
const AI_ANSWER_AND_SEARCH_BOTS = [
  "Googlebot",
  "bingbot",
  "Applebot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "DuckAssistBot",
  "Bravebot",
  "YouBot",
  "ExaSearchBot",
  "LinkupBot",
  "ShapBot",
];

// 2. Foundation model crawlers: allowed so future model weights recognize Waitlyze.
const FOUNDATION_AI_BOTS = ["GPTBot", "ClaudeBot"];

// 3. Social & messaging link preview bots: ensure rich preview unfurls work everywhere.
const SOCIAL_PREVIEW_BOTS = ["facebookexternalhit", "Twitterbot"];

// 4. Pure AI training scrapers & commercial crawler freeloaders: heavy load, zero search citations.
const BLOCKED_SCRAPERS = [
  "meta-externalagent",
  "meta-externalads",
  "Reflectionbot",
  "ElevenlabsCrawler",
  "AionBot",
  "TokenFoundryBot",
  "Bytespider",
  "CCBot",
  "AwarioBot",
  "QlyzeBot",
  "Barkrowler",
  "SERankingBacklinksBot",
  "SenderBot",
  "TernCrawler",
  "SQLSpider",
  "SpiderLing",
];

function rulesText(userAgent, disallow, allow = null) {
  const lines = userAgent
    .split("\n")
    .map((agent) => `User-Agent: ${agent}`)
    .join("\n");
  return [
    lines,
    ...disallow.map((path) => `Disallow: ${path}`),
    ...(allow ? allow.map((path) => `Allow: ${path}`) : []),
  ].join("\n");
}

// Hand-rolled robots.txt (instead of the Next metadata route) so the file can
// carry directives Next's robots helper cannot express — the Content-Signal
// preference declaration (https://contentsignals.org) and an Agentmap pointer
// to the ARD manifest.
export async function GET() {
  const body = [
    "# Content usage preferences (https://contentsignals.org): Waitlyze permits",
    "# AI training, AI input, and search indexing of public content.",
    "Content-Signal: ai-train=yes, search=yes, ai-input=yes",
    "",
    `Agentmap: ${SITE_URL}/.well-known/ard.json`,
    `# Product and documentation index: ${SITE_URL}/llms.txt`,
    `# Full product context: ${SITE_URL}/llms-full.txt`,
    "# Public feature, template and documentation pages are crawlable.",
    "",
    rulesText(
      [...AI_ANSWER_AND_SEARCH_BOTS, ...FOUNDATION_AI_BOTS, ...SOCIAL_PREVIEW_BOTS].join("\n"),
      PRIVATE_PATHS,
      ["/"],
    ),
    "",
    rulesText("*", PRIVATE_PATHS, ["/"]),
    "",
    rulesText(BLOCKED_SCRAPERS.join("\n"), ["/"]),
    "",
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    "",
  ].join("\n");

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
