import { readFile } from "node:fs/promises";

// Offline triage only: no crawling, email sending, or contact-form submission.
const inputPath = process.argv[2];
if (!inputPath) {
  console.error("Usage: node scripts/seo-link-opportunities.mjs <evidence.json>");
  process.exit(1);
}

const input = JSON.parse(await readFile(inputPath, "utf8"));
const now = Date.now();
const thresholds = { minTraffic: 100, minDr: 10, maxAgeDays: 30 };
const host = (value) => {
  const url = new URL(value.includes("://") ? value : `https://${value}`);
  if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) {
    throw new Error(`Expected a public web URL: ${value}`);
  }
  return url.hostname.toLowerCase().replace(/^www\./, "");
};
const withinDomain = (domain, owner) => domain === owner || domain.endsWith(`.${owner}`);
const recipient = (row) => row.contact?.email?.trim().toLowerCase() || "";
const isNumber = (value) => typeof value === "number" && Number.isFinite(value) && value >= 0;
const fresh = (value) => {
  const age = now - Date.parse(value);
  return age >= 0 && age <= thresholds.maxAgeDays * 86400000;
};
const hasText = (value) => typeof value === "string" && value.trim().length > 0;
const ownDomain = host(input.site);
if (!Array.isArray(input.competitors) || !Array.isArray(input.prospects)) {
  throw new Error("competitors and prospects must be arrays");
}

// Keyword-overlap selection requires observed Ahrefs evidence, not brand similarity.
const competitors = input.competitors
  .filter(
    (row) =>
      row.source === "ahrefs" &&
      hasText(row.sourceUrl) &&
      fresh(row.checkedAt) &&
      isNumber(row.commonKeywords) &&
      row.commonKeywords > 0 &&
      isNumber(row.organicTraffic) &&
      row.organicTraffic >= thresholds.minTraffic &&
      row.relevant === true &&
      !withinDomain(host(row.domain), ownDomain),
  )
  .sort((a, b) => b.commonKeywords - a.commonKeywords)
  .filter(
    (row, index, rows) =>
      rows.findIndex((item) => host(item.domain) === host(row.domain)) === index,
  )
  .slice(0, 5)
  .map((row) => ({ ...row, domain: host(row.domain) }));
const competitorDomains = new Set(competitors.map((row) => row.domain));
const allCompetitorDomains = new Set(input.competitors.map((row) => host(row.domain)));
// Restrictive evidence applies across every linked domain/recipient group, regardless of order.
const blocked = Object.fromEntries(
  ["suppressed", "contacted"].map((flag) => {
    const domains = new Set(
      input.prospects.filter((row) => row[flag] === true).map((row) => host(row.domain)),
    );
    const emails = new Set(
      input.prospects
        .filter((row) => row[flag] === true)
        .map(recipient)
        .filter(Boolean),
    );
    let changed = true;
    while (changed) {
      changed = false;
      for (const row of input.prospects) {
        const domain = host(row.domain);
        const email = recipient(row);
        if (!domains.has(domain) && !(email && emails.has(email))) continue;
        if (!domains.has(domain)) {
          domains.add(domain);
          changed = true;
        }
        if (email && !emails.has(email)) {
          emails.add(email);
          changed = true;
        }
      }
    }
    return [flag, { domains, emails }];
  }),
);
const isBlocked = (row, flag) =>
  blocked[flag].domains.has(host(row.domain)) || blocked[flag].emails.has(recipient(row));

const prospects = input.prospects.map((row) => {
  const domain = host(row.domain);
  const reasons = [];
  const missing = [];
  if (
    withinDomain(domain, ownDomain) ||
    [...allCompetitorDomains].some((owner) => withinDomain(domain, owner))
  )
    reasons.push("Owned or competitor domain");
  if (row.alreadyLinks === true) reasons.push("Already links to the site");
  if (isBlocked(row, "suppressed")) reasons.push("Suppressed or opted out");
  if (isBlocked(row, "contacted")) reasons.push("Already contacted; review reply history");
  if (row.spam === true) reasons.push("Spam or link-selling evidence");
  if (row.relevant === false) reasons.push("Not relevant to pre-launch waitlists");
  if (row.relevant !== true) missing.push("Confirm editorial relevance");
  if (row.spam !== false) missing.push("Review spam and link-selling signals");
  if (row.alreadyLinks !== false) missing.push("Check existing backlink");
  if (row.contacted !== false || row.suppressed !== false)
    missing.push("Check outreach history and suppression list");
  if (row.source !== "ahrefs" || !hasText(row.sourceUrl) || !fresh(row.checkedAt)) {
    missing.push("Fresh Ahrefs metrics with source URL required");
  }
  for (const [field, minimum] of [
    ["organicTraffic", thresholds.minTraffic],
    ["dr", thresholds.minDr],
  ]) {
    if (!isNumber(row[field])) missing.push(`Missing ${field}`);
    else if (row[field] < minimum) reasons.push(`${field} below ${minimum}`);
  }
  if (isNumber(row.dr) && row.dr > 100) missing.push("DR must be between 0 and 100");
  const linksTo = Array.isArray(row.linksTo) ? row.linksTo.map(host) : [];
  const overlaps = [...new Set(linksTo.filter((value) => competitorDomains.has(value)))];
  if (!overlaps.length) missing.push("No backlink intersection with a selected competitor");
  const evidence = row.editorialEvidence;
  if (!hasText(evidence?.excerpt) || !hasText(evidence?.angle) || !fresh(evidence?.checkedAt)) {
    missing.push("Fresh page excerpt and matching pitch angle required");
  }
  if (!hasText(evidence?.url) || host(evidence.url) !== domain)
    missing.push("Editorial source must be on the prospect domain");
  const contact = row.contact;
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact?.email ?? "");
  const validForm = hasText(contact?.formUrl) && host(contact.formUrl) === domain;
  const verifiedContact =
    (validEmail || validForm) &&
    hasText(contact?.sourceUrl) &&
    host(contact.sourceUrl) === domain &&
    fresh(contact?.checkedAt);
  if (!verifiedContact)
    missing.push("Verify a published email or contact form on the prospect site");
  const status = reasons.length ? "exclude" : missing.length ? "research" : "draft_ready";
  const score = Math.round(
    Math.min(overlaps.length, 3) * 10 +
      Math.min(Math.log10((isNumber(row.organicTraffic) ? row.organicTraffic : 0) + 1) * 6, 30) +
      Math.min(isNumber(row.dr) ? row.dr : 0, 100) * 0.2 +
      (row.relevant === true ? 20 : 0),
  );
  return {
    ...row,
    domain,
    status,
    score,
    reasons,
    missing,
    competitorIntersections: overlaps,
    draft:
      status === "draft_ready"
        ? {
            channel: validEmail ? "email" : "contact_form",
            destination: validEmail ? contact.email : contact.formUrl,
            subject: "Waitlyze for your pre-launch waitlist guide",
            body: `Hi there,\n\nI’m Falak, the founder of Waitlyze. I read ${evidence.url}.\n\n${evidence.angle}\n\nWaitlyze is an open-source pre-launch waitlist platform with hosted pages, embeds, verified referrals, and an MCP server. Would you consider evaluating it for your guide? Product details: https://waitlyze.com/features\n\nThanks,\nFalak\n\nIf this is not relevant, let me know and I will not follow up.`,
          }
        : null,
  };
});
const order = { draft_ready: 0, research: 1, exclude: 2 };
prospects.sort((a, b) => order[a.status] - order[b.status] || b.score - a.score);
// Select the strongest eligible page per domain; incomplete rows cannot reserve a domain.
const selected = new Set();
for (const row of prospects) {
  if (row.status !== "draft_ready") continue;
  if (selected.has(row.domain)) {
    row.status = "exclude";
    row.reasons.push("Duplicate domain with an eligible draft in this batch");
    row.draft = null;
  } else selected.add(row.domain);
}
prospects.sort((a, b) => order[a.status] - order[b.status] || b.score - a.score);
console.log(
  JSON.stringify(
    {
      site: ownDomain,
      generatedAt: new Date(now).toISOString(),
      thresholds,
      competitors,
      prospects,
    },
    null,
    2,
  ),
);
