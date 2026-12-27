// Submit URLs to IndexNow (Bing, Yandex, Seznam, Naver and others).
// Google does not support IndexNow; use Search Console for Google.
//
//   node scripts/indexnow.mjs                 # submit all live sitemap URLs
//   node scripts/indexnow.mjs <url> ...       # submit specific URLs
//   node scripts/indexnow.mjs --due           # submit blog posts published in the last 24 hours
//   node scripts/indexnow.mjs --due --dry-run # print due URLs without submitting
//
// Optional: --at <ISO date> evaluates --due at another time (for manual checks/backfills).
// The key file is served from /public so engines can verify ownership of the host.

import { readdirSync, readFileSync } from "node:fs";

const HOST = "waitlyze.com";
const ORIGIN = `https://${HOST}`;
const DUE_WINDOW_MS = 24 * 60 * 60 * 1000;

const args = process.argv.slice(2);
let dueMode = false;
let dryRun = false;
let now = Date.now();
const explicitUrls = [];

for (let index = 0; index < args.length; index += 1) {
  const arg = args[index];
  if (arg === "--due") {
    if (explicitUrls.length) throw new Error("Use either --due or explicit URLs, not both.");
    dueMode = true;
  } else if (arg === "--dry-run") {
    dryRun = true;
  } else if (arg === "--at") {
    const value = args[++index];
    const parsed = value ? Date.parse(value) : Number.NaN;
    if (!Number.isFinite(parsed)) throw new Error("--at requires a valid ISO date.");
    now = parsed;
  } else if (arg.startsWith("--")) {
    throw new Error(`Unknown option: ${arg}`);
  } else {
    if (dueMode) throw new Error("Use either --due or explicit URLs, not both.");
    explicitUrls.push(arg);
  }
}

const keyFile = readdirSync(new URL("../public/", import.meta.url)).find((name) =>
  /^[a-f0-9]{32}\.txt$/.test(name),
);
if (!keyFile) throw new Error("No IndexNow key file (<32 hex chars>.txt) found in public/.");
const key = keyFile.replace(/\.txt$/, "");

async function sitemapUrls() {
  const response = await fetch(`${ORIGIN}/sitemap.xml`);
  if (!response.ok) throw new Error(`Sitemap fetch failed: ${response.status}`);
  const xml = await response.text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
}

function dueBlogUrls() {
  const blogDir = new URL("../content/blog/", import.meta.url);
  return readdirSync(blogDir)
    .filter((name) => name.endsWith(".mdx"))
    .map((name) => {
      const source = readFileSync(new URL(name, blogDir), "utf8");
      const match = source.match(/^date:\s*["']?([^"'\s]+)["']?\s*$/m);
      const publishedAt = match ? Date.parse(match[1]) : Number.NaN;
      return {
        url: `${ORIGIN}/blog/${name.slice(0, -4)}`,
        publishedAt,
      };
    })
    .filter(
      ({ publishedAt }) =>
        Number.isFinite(publishedAt) && publishedAt <= now && now - publishedAt < DUE_WINDOW_MS,
    )
    .sort((a, b) => a.publishedAt - b.publishedAt)
    .map(({ url }) => url);
}

async function assertLive(urls) {
  for (const url of urls) {
    const response = await fetch(url, { redirect: "follow" });
    await response.arrayBuffer();
    if (!response.ok)
      throw new Error(`Not submitting ${url}: live page returned HTTP ${response.status}.`);
  }
}

let urlList;
if (dueMode) {
  urlList = dueBlogUrls();
  if (!urlList.length) {
    console.log("IndexNow: no blog articles due in the last 24 hours; nothing to submit.");
    process.exit(0);
  }
} else {
  urlList = explicitUrls.length ? explicitUrls : await sitemapUrls();
}

if (dryRun) {
  console.log(`IndexNow (dry run): ${urlList.length} URL(s)`);
  for (const url of urlList) console.log(url);
  process.exit(0);
}

if (dueMode) await assertLive(urlList);

const response = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: HOST, key, keyLocation: `${ORIGIN}/${keyFile}`, urlList }),
});

// 200 = accepted, 202 = accepted pending key validation. Anything else needs attention.
console.log(`IndexNow: submitted ${urlList.length} URL(s), HTTP ${response.status}`);
if (response.status !== 200 && response.status !== 202) {
  console.error(await response.text());
  process.exit(1);
}
