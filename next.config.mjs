import { readdirSync, readFileSync } from "node:fs";

import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import { withPostHogConfig } from "@posthog/nextjs-config";
import { createMDX } from "fumadocs-mdx/next";
import { parse } from "jsonc-parser";

const workerConfig = parse(readFileSync(new URL("./wrangler.jsonc", import.meta.url), "utf8"));
const workerVars = workerConfig.vars || {};

let latestMigration = "";
try {
  latestMigration =
    readdirSync(new URL("./migrations", import.meta.url))
      .filter((file) => file.endsWith(".sql"))
      .sort()
      .at(-1) || "";
} catch {
  latestMigration = "";
}

const publicClientEnv = {
  NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN:
    process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN || workerVars.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN,
  NEXT_PUBLIC_POSTHOG_HOST:
    process.env.NEXT_PUBLIC_POSTHOG_HOST || workerVars.NEXT_PUBLIC_POSTHOG_HOST,
  NEXT_PUBLIC_CHATGPT_PLUGIN_URL:
    process.env.NEXT_PUBLIC_CHATGPT_PLUGIN_URL || workerVars.NEXT_PUBLIC_CHATGPT_PLUGIN_URL || "",
  NEXT_PUBLIC_CLAUDE_CONNECTOR_URL:
    process.env.NEXT_PUBLIC_CLAUDE_CONNECTOR_URL ||
    workerVars.NEXT_PUBLIC_CLAUDE_CONNECTOR_URL ||
    "",
};

/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [
      {
        // RFC 8288 Link headers advertising the agent-facing surfaces next to
        // the canonical homepage.
        source: "/",
        headers: [
          {
            key: "Link",
            value:
              '</.well-known/api-catalog>; rel="api-catalog", ' +
              '</openapi.json>; rel="service-desc", ' +
              '</docs/api/reference>; rel="service-doc", ' +
              '</.well-known/ard.json>; rel="ard"',
          },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/:path((?!llms\\.mdx/|api/|_next/|\\.well-known/).*)\\.md",
        destination: "/api/md/:path",
      },
    ];
  },
  // Worker vars are runtime-only. Explicitly expose the public client values
  // while Next.js builds the browser bundle, using wrangler.jsonc as the source.
  env: {
    ...publicClientEnv,
    WAITLYZE_EXPECTED_MIGRATION: latestMigration,
  },
  experimental: {
    serverActions: { bodySizeLimit: "5mb" },
    optimizePackageImports: [
      "@hugeicons/core-free-icons",
      "@hugeicons/react",
      "date-fns",
      "recharts",
      "echarts",
      "lucide-react",
    ],
  },
  outputFileTracingExcludes: {
    "*": [
      "node_modules/prisma/**",
      "node_modules/@prisma/engines/**",
      "node_modules/@prisma/engines-version/**",
      "node_modules/wrangler/**",
      "node_modules/@opennextjs/**",
      "node_modules/workerd/**",
    ],
  },
  // Better Auth's minimal entry point deliberately does not import Kysely, but
  // OpenNext bundles the complete external package. Keep its optional runtime
  // modules in the traced server output so that package bundling can resolve
  // every Better Auth export without putting Kysely on the request hot path.
  outputFileTracingIncludes: {
    "/*": ["node_modules/@better-auth/kysely-adapter/**/*", "node_modules/kysely/**/*"],
  },
  images: {
    // Workers don't provide the Next.js sharp optimizer. Serve source images
    // directly; the Cloudflare CDN can cache them at the edge.
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
        port: "",
      },
      {
        protocol: "https",
        hostname: "assets.waitlyze.com",
        port: "",
      },
      {
        protocol: "https",
        hostname: "r2.waitlyze.com",
        port: "",
      },
    ],
  },
  turbopack: {
    ignoreIssue: [
      {
        // Prisma's generated WASM loader resolves dynamically; the warning is
        // expected and only adds noise to production builds.
        path: /[\\/]loadWasm\.ts$/,
      },
    ],
  },
  serverExternalPackages: [
    "@prisma/client",
    ".prisma/client",
    "@prisma/adapter-d1",
    "@prisma/adapter-better-sqlite3",
    "better-sqlite3",
    "better-auth",
  ],
  async redirects() {
    return [
      ...["/waitlists", "/waitlist", "/overview"].map((source) => ({
        source: `${source}/:path*`,
        destination: "/projects/:path*",
        permanent: true,
      })),
      {
        source: "/docs/api",
        destination: "/docs/api/reference",
        permanent: true,
      },
      {
        source: "/docs/mcp",
        destination: "/docs/api/mcp",
        permanent: true,
      },
      {
        source: "/docs/cli",
        destination: "/docs/api/cli",
        permanent: true,
      },
      {
        source: "/wait-lists/:path*",
        destination: "/projects/:path*",
        permanent: true,
      },
      {
        source: "/changelog",
        destination: "https://waitlyze.userjot.com/updates",
        permanent: true,
      },
      {
        source: "/docs/changelog",
        destination: "https://waitlyze.userjot.com/updates",
        permanent: true,
      },
      {
        source: "/docs/changelog.md",
        destination: "https://waitlyze.userjot.com/updates",
        permanent: true,
      },
      {
        source: "/docs/notifications",
        destination: "/docs/slack",
        permanent: true,
      },
      {
        source: "/dashboard/:path*",
        destination: "/projects/:path*",
        permanent: true,
      },
      // Consolidated thin/duplicate blog tag archives into substantive topic hubs (>= 3 posts).
      { source: "/blog/tag/launch-strategy", destination: "/blog/tag/launch", permanent: true },
      { source: "/blog/tag/referral", destination: "/blog/tag/referrals", permanent: true },
      { source: "/blog/tag/rewards", destination: "/blog/tag/referrals", permanent: true },
      { source: "/blog/tag/seo", destination: "/blog/tag/seo-aeo", permanent: true },
      { source: "/blog/tag/aeo", destination: "/blog/tag/seo-aeo", permanent: true },
      { source: "/blog/tag/technical", destination: "/blog/tag/seo-aeo", permanent: true },
      { source: "/blog/tag/ai-growth", destination: "/blog/tag/seo-aeo", permanent: true },
      { source: "/blog/tag/next-js", destination: "/blog/tag/seo-aeo", permanent: true },
      { source: "/blog/tag/social-proof", destination: "/blog/tag/conversion", permanent: true },
      { source: "/blog/tag/engagement", destination: "/blog/tag/launch", permanent: true },
      { source: "/blog/tag/attribution", destination: "/blog/tag/analytics", permanent: true },
      { source: "/blog/tag/validation", destination: "/blog/tag/analytics", permanent: true },
      { source: "/blog/tag/case-studies", destination: "/blog/tag/referrals", permanent: true },
      { source: "/blog/tag/templates", destination: "/blog/tag/email", permanent: true },
      { source: "/blog/tag/examples", destination: "/blog/tag/conversion", permanent: true },
    ];
  },
};

const withMDX = createMDX();

// Upload privately during a configured production build; never publish source maps.
const configured = withMDX(nextConfig);
export default process.env.POSTHOG_API_KEY
  ? withPostHogConfig(configured, {
      personalApiKey: process.env.POSTHOG_API_KEY,
      projectId: "517033",
      host: "https://us.posthog.com",
      logLevel: "warn",
      sourcemaps: { enabled: true, deleteAfterUpload: true, releaseName: "waitlyze" },
    })
  : configured;

if (process.env.NODE_ENV === "development" && process.env.DISABLE_OPENNEXT_CF_DEV !== "1") {
  initOpenNextCloudflareForDev();
}
