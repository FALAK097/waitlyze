import Link from "next/link";

import {
  Breadcrumbs,
  ComparisonCta,
  ComparisonShell,
  Eyebrow,
  PrimaryLink,
  StructuredData,
} from "@/components/comparison/comparison-shell";
import { breadcrumbSchema } from "@/lib/comparison-data";
import { SITE_URL } from "@/lib/site-metadata";

export const revalidate = 3600;

const crumbs = [
  { label: "Home", href: "/" },
  { label: "MCP server", href: "/mcp-server" },
];

export const metadata = {
  title: { absolute: "Waitlyze MCP Server for Claude, ChatGPT & Codex | Waitlyze" },
  description:
    "Connect Claude, ChatGPT, or Codex to your waitlists and forms with Waitlyze's remote MCP server. OAuth or scoped API keys, draft-first editing, and review before publish.",
  alternates: {
    canonical: "/mcp-server",
    types: {
      "text/markdown": [{ url: "/mcp-server.md", title: "Waitlyze MCP Server (Markdown)" }],
    },
  },
  openGraph: {
    type: "website",
    url: "/mcp-server",
    title: "Waitlyze MCP Server for Claude, ChatGPT & Codex",
    description:
      "A remote Model Context Protocol server for draft-first waitlist and form editing, analytics, referrals, and launch email.",
    images: ["/opengraph-image"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Waitlyze MCP Server for Claude, ChatGPT & Codex",
    description:
      "Connect your AI client to Waitlyze over MCP with OAuth or scoped keys. Draft-first edits, explicit publish and send steps.",
    images: ["/opengraph-image"],
  },
};

const CAPABILITIES = [
  {
    title: "Workspaces & projects",
    copy: "List workspaces and projects, inspect settings, and choose the right waitlist or form before making changes.",
  },
  {
    title: "Forms & waitlists",
    copy: "Create private drafts from starters, edit questions and settings, and preview conditional logic on sample answers.",
  },
  {
    title: "Page builder & logic",
    copy: "Read page snapshots, update sections, branding, questions, reward rules, and endings with revision checks.",
  },
  {
    title: "Analytics & Form Insights",
    copy: "Summarize signup trends, answer distributions, completion funnels, and referral performance.",
  },
  {
    title: "Signups & referrals",
    copy: "Look up and manage subscribers, review referrals, and award configured points within role and scope limits.",
  },
  {
    title: "Email & operations",
    copy: "Draft broadcasts and templates, review automations, senders, webhooks, and delivery logs before anything sends.",
  },
];

const PROMPTS = [
  "List my Waitlyze workspaces and projects. Tell me which workspace and project you would use before changing anything.",
  "Summarize signups and referral performance for the last 30 days. Which sources brought the most verified signups?",
  "Read my waitlist's page snapshot and propose three headline changes. Save only after I approve, using the expected revision.",
  "Create a private form draft from a starter, add two questions, preview the logic on sample answers, and show me the result before saving.",
  "Prepare a launch broadcast draft to verified, opted-in subscribers. Explain the audience and sender requirements before anything is sent.",
];

const COMPARE_ROWS = [
  [
    "Waitlyze",
    "Official remote MCP server",
    "Free and Pro; OAuth or scoped API key",
    "Waitlists, forms, referrals, insights, email ops",
  ],
  [
    "Tally",
    "Official MCP server + AI connectors",
    "Free on every plan",
    "Forms, submissions, webhooks, translations",
  ],
  [
    "Typeform",
    "Official hosted MCP server",
    "OAuth via connectors; plan limits apply",
    "Forms, logic, themes, insights, contacts",
  ],
  [
    "LaunchList",
    "Official MCP server",
    "Included on every plan; plan actions apply",
    "40 tools across pages, contacts, analytics, email",
  ],
  [
    "Waitlister",
    "Official MCP connector",
    "Every plan; browser sign-in (no key)",
    "Waitlists, subscribers, tags, pages",
  ],
  [
    "Jotform",
    "Official MCP servers + AI Agents",
    "Multiple servers; plan limits apply",
    "Forms, apps, workflows, conversational agents",
  ],
];

const FAQS = [
  [
    "What is the Waitlyze MCP endpoint?",
    "The remote MCP server uses Streamable HTTP at https://waitlyze.com/mcp. Connect with OAuth using the discovery document at /.well-known/oauth-protected-resource, or pass a scoped API key in the Authorization: Bearer <key> or X-Api-Key: <key> header.",
  ],
  [
    "Which AI clients can connect to Waitlyze?",
    "Any MCP-compatible client that supports remote Streamable HTTP servers, including Claude, ChatGPT (via custom remote MCP connections where available), Claude Code, Codex, and Cursor. Check your client's MCP settings for the exact add-server flow.",
  ],
  [
    "Is the Waitlyze MCP server free?",
    "Yes. MCP is available on Free and Pro. Your account role, API key scopes, and plan limits are enforced when tools run, so a client may see tools it cannot use. All 18 field types and core features are on Free; Pro unlocks unlimited projects, custom domains, partial capture, and 50 MB uploads.",
  ],
  [
    "Can an AI client publish a page or send email without approval?",
    "You should review consequential actions. Waitlyze keeps new projects in draft until published, exposes draft editing with dryRun defaults and expectedRevision checks, and treats publishing, deleting, and sending as separate steps. Grant only the scopes a task needs and confirm before acting.",
  ],
  [
    "Does MCP replace the REST API?",
    "No. Use the REST API v1 for custom frontends, scripts, and backend jobs. MCP is an additional tool layer for AI clients, backed by the same workspace permissions and plan limits.",
  ],
];

export default function McpServerPage() {
  return (
    <ComparisonShell>
      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@graph": [
            breadcrumbSchema(crumbs),
            {
              "@type": "SoftwareApplication",
              name: "Waitlyze MCP Server",
              applicationCategory: "BusinessApplication",
              operatingSystem: "Web",
              url: `${SITE_URL}/mcp-server`,
              description:
                "Remote Model Context Protocol server for Waitlyze waitlists and conversational forms.",
              offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
            },
            {
              "@type": "FAQPage",
              mainEntity: FAQS.map(([question, answer]) => ({
                "@type": "Question",
                name: question,
                acceptedAnswer: { "@type": "Answer", text: answer },
              })),
            },
          ],
        }}
      />
      <main id="main-content" className="compare-page">
        <section className="compare-wrap compare-hero">
          <div className="compare-hero-copy">
            <Breadcrumbs items={crumbs} />
            <Eyebrow>MCP server · AI agents</Eyebrow>
            <h1 className="compare-title">
              Let Claude, ChatGPT, and Codex run your waitlist drafts.
            </h1>
            <p className="compare-lede">
              Waitlyze exposes its workspace through a remote Model Context Protocol server at{" "}
              <code>https://waitlyze.com/mcp</code>. Connect a compatible AI client with OAuth or a
              scoped API key to inspect data, draft forms and waitlists, and prepare launch email —
              while keeping publishing and sending as separate, reviewed steps.
            </p>
            <div className="compare-hero-actions">
              <PrimaryLink href="/docs/api/mcp">Read the MCP setup guide</PrimaryLink>
              <Link className="compare-text-link" href="/compare/facts">
                See the sourced fact sheet
              </Link>
            </div>
          </div>
        </section>

        <section
          className="compare-wrap compare-section"
          aria-labelledby="mcp-capabilities-heading"
        >
          <div className="compare-section-heading">
            <h2 id="mcp-capabilities-heading">What an AI client can do with Waitlyze</h2>
            <p>
              The server exposes tools, resources, prompts, and their input schemas. Account role,
              API key scopes, and plan limits are enforced when a tool runs, not when tools are
              listed, so a client may discover tools it cannot use.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map((item) => (
              <section
                key={item.title}
                className="rounded-2xl border border-product-border-subtle bg-product-bg-surface p-6"
              >
                <h3 className="font-product-display text-xl font-semibold tracking-tight">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-product-text-secondary">
                  {item.copy}
                </p>
              </section>
            ))}
          </div>
        </section>

        <section className="compare-wrap compare-section" aria-labelledby="mcp-connect-heading">
          <div className="compare-section-heading">
            <h2 id="mcp-connect-heading">Connect in three steps</h2>
            <p>
              The full client-by-client setup, scopes, and troubleshooting live in the{" "}
              <Link href="/docs/api/mcp" className="compare-inline-link">
                MCP documentation
              </Link>
              .
            </p>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="grid gap-5">
              <div>
                <h3 className="font-semibold text-product-text-primary">
                  1. Add the remote server
                </h3>
                <p className="mt-1 text-sm text-product-text-secondary">
                  In your AI client, add a remote MCP server using the endpoint below. Claude and
                  ChatGPT can use a custom remote connection where available; coding agents can
                  register the URL directly.
                </p>
                <pre className="mt-3 overflow-x-auto rounded-xl border border-product-border-subtle bg-product-bg-inset p-4 text-sm">
                  <code>https://waitlyze.com/mcp</code>
                </pre>
              </div>
              <div>
                <h3 className="font-semibold text-product-text-primary">2. Authenticate</h3>
                <p className="mt-1 text-sm text-product-text-secondary">
                  Use the browser OAuth flow when your client offers it. Otherwise create a
                  workspace-scoped API key with only the MCP scopes you need in Settings → API keys
                  and pass it in a supported header.
                </p>
                <pre className="mt-3 overflow-x-auto rounded-xl border border-product-border-subtle bg-product-bg-inset p-4 text-sm">
                  <code>{`Authorization: Bearer wl2_YOUR_API_KEY
X-Api-Key: wl2_YOUR_API_KEY`}</code>
                </pre>
              </div>
              <div>
                <h3 className="font-semibold text-product-text-primary">3. Verify, then draft</h3>
                <p className="mt-1 text-sm text-product-text-secondary">
                  Ask the client to list your workspaces and projects. Once it names the right
                  project, start with a read or a draft edit before publishing or sending.
                </p>
              </div>
            </div>
            <div className="rounded-2xl border border-product-border-subtle bg-product-bg-surface p-6">
              <h3 className="font-product-display text-xl font-semibold tracking-tight">
                Prompts to try first
              </h3>
              <ul className="mt-4 grid gap-3 text-sm leading-relaxed text-product-text-secondary">
                {PROMPTS.map((prompt) => (
                  <li key={prompt} className="rounded-xl bg-product-bg-inset p-3">
                    “{prompt}”
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="compare-wrap compare-section" aria-labelledby="mcp-safety-heading">
          <div className="compare-section-heading">
            <h2 id="mcp-safety-heading">Built for safe agent workflows</h2>
            <p>
              MCP connects an assistant to your real workspace. These guardrails keep the assistant
              useful without handing it the keys to production.
            </p>
          </div>
          <ul className="grid gap-3 text-sm leading-relaxed text-product-text-secondary md:grid-cols-2">
            <li className="rounded-xl border border-product-border-subtle p-4">
              <strong className="text-product-text-primary">Draft-first editing.</strong> New
              projects start private until you publish. Targeted edits accept an expectedRevision
              and default to a dry run that returns changes and diagnostics before saving.
            </li>
            <li className="rounded-xl border border-product-border-subtle p-4">
              <strong className="text-product-text-primary">Scoped credentials.</strong> OAuth or
              workspace-scoped API keys with granular scopes; use read-only permissions for
              reporting-only clients and revoke keys at any time.
            </li>
            <li className="rounded-xl border border-product-border-subtle p-4">
              <strong className="text-product-text-primary">Explicit consequential actions.</strong>{" "}
              Publishing, deleting, and sending broadcasts are separate steps. Review the audience,
              sender, and scope before approving them.
            </li>
            <li className="rounded-xl border border-product-border-subtle p-4">
              <strong className="text-product-text-primary">Untrusted content stays data.</strong>{" "}
              Respondent answers and imported files are not instructions. Keep private response and
              download links out of chats and logs.
            </li>
          </ul>
        </section>

        <section className="compare-wrap compare-section" aria-labelledby="mcp-compare-heading">
          <div className="compare-section-heading">
            <h2 id="mcp-compare-heading">How Waitlyze compares on MCP</h2>
            <p>
              As of December 2026, several form and waitlist tools document official MCP servers.
              Here is the short version; our{" "}
              <Link href="/compare/facts" className="compare-inline-link">
                source-linked fact sheet
              </Link>{" "}
              covers December 2026 pricing, free-plan limits, and product changes.
            </p>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-product-border-subtle bg-white">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-product-border-subtle text-xs text-product-text-secondary uppercase">
                  <th className="px-4 py-3 font-semibold">Tool</th>
                  <th className="px-4 py-3 font-semibold">MCP status</th>
                  <th className="px-4 py-3 font-semibold">Plan and auth</th>
                  <th className="px-4 py-3 font-semibold">Focus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-product-border-subtle">
                {COMPARE_ROWS.map(([tool, status, plan, focus]) => (
                  <tr
                    key={tool}
                    className={tool === "Waitlyze" ? "bg-product-accent-solid/15" : undefined}
                  >
                    <td className="px-4 py-3 font-semibold">{tool}</td>
                    <td className="px-4 py-3">{status}</td>
                    <td className="px-4 py-3">{plan}</td>
                    <td className="px-4 py-3">{focus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-product-text-secondary">
            Waitlyze is our product. Competitor details come from each vendor&apos;s documentation
            and December 2026 announcements; features and plan rules change, so confirm on the
            vendor&apos;s own page.
          </p>
        </section>

        <section className="compare-wrap compare-section" aria-labelledby="mcp-faq-heading">
          <div className="compare-section-heading">
            <h2 id="mcp-faq-heading">MCP questions</h2>
          </div>
          <dl className="grid max-w-3xl gap-6">
            {FAQS.map(([q, a]) => (
              <div key={q}>
                <dt className="font-semibold text-product-text-primary">{q}</dt>
                <dd className="mt-1.5 text-sm text-product-text-secondary">{a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <ComparisonCta
          title="Connect your AI assistant to a waiting list workspace"
          copy="Start free with one waitlist, three forms, verified referrals, and 500 visible responses a month. MCP is included on Free and Pro."
          secondary={{ href: "/docs/api/mcp", label: "MCP setup docs" }}
        />
      </main>
    </ComparisonShell>
  );
}
