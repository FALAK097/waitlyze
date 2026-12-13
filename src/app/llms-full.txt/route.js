import { WAITLYZE_PRICING } from "@/lib/billing/pricing.mjs";
import { getPosts } from "@/lib/blog-source";
import { FEATURES_LIST } from "@/lib/features-data";
import { GLOSSARY_TERMS } from "@/lib/glossary-data";
import { SITE_DESCRIPTION, SITE_URL } from "@/lib/site-metadata";
import { docsLlms } from "@/lib/source";
import { listTemplates } from "@/lib/templates/catalog.mjs";
import { getGalleryMeta } from "@/lib/templates/gallery.mjs";
import { listTools } from "@/lib/tools/registry.mjs";
import { USE_CASES } from "@/lib/use-cases-data";

export const revalidate = false;

export async function GET() {
  const docsFull = await docsLlms.full();
  const templates = listTemplates();
  const posts = getPosts();
  const tools = listTools();

  const toolsSection = tools
    .map(
      (tool) => `### Tool: ${tool.title} (${tool.path})
Priority: ${tool.priority}
Summary: ${tool.directAnswer}
Formula / Method: ${tool.howItWorks.formula}
Privacy: ${tool.privacyNotice}
`,
    )
    .join("\n");

  const templatesSection = templates
    .map((t) => {
      const meta = getGalleryMeta(t.id);
      return `### Template: ${t.name} (/templates/${t.id})
Project type: ${t.kind === "FORM" ? "Form" : "Waitlist"}
Category: ${t.category}
Use Case: ${meta?.useCase || t.description}
Best for: ${meta?.bestFor.join(", ") || "Launches"}
`;
    })
    .join("\n");

  const blogSection = (
    await Promise.all(
      posts.map(async (p) => {
        const text = await p.data.getText("processed");
        return `### Blog: ${p.data.title} (${p.url})
Author: ${p.data.author}
Tags: ${p.data.tags.join(", ")}
TL;DR: ${p.data.tldr}

${text}
`;
      }),
    )
  ).join("\n---\n\n");

  const fullContent = `# Waitlyze: Complete Knowledge Base & Documentation Context

> ${SITE_DESCRIPTION}
Canonical: ${SITE_URL}

---

## 1. Product Overview & Architecture
Waitlyze is the open-source form builder and waitlist software for modern teams. Manage both **Waitlists** (\`/w/[slug]\`) and **Forms** (\`/f/[slug]\` in conversational, multi-step, classic, and landing modes) in one Projects workspace.
- Form Builder pillar: ${SITE_URL}/form-builder
- Waitlist Software pillar: ${SITE_URL}/waitlist-software
- Interactive 5-tab Demo: ${SITE_URL}/demo
- Features catalog: ${SITE_URL}/features (${FEATURES_LIST.length} dedicated feature guides)
- Use Cases: ${SITE_URL}/use-cases (${USE_CASES.length} playbooks) & Glossary: ${SITE_URL}/glossary (${GLOSSARY_TERMS.length} terms)
- Pricing: ${SITE_URL}/pricing
- About Waitlyze: ${SITE_URL}/about
- Platform comparisons: ${SITE_URL}/compare and ${SITE_URL}/compare/forms
- Alternatives: ${SITE_URL}/alternatives
- Security & Compliance: ${SITE_URL}/security, ${SITE_URL}/dpa, ${SITE_URL}/subprocessors
- Zero-code hosted pages (/w/slug & /f/slug) and embed widgets (/js/embed.js supporting inline, modal, drawer, fab, triggers, and AnyForm wrapForm)
- 18 field types, conditional show/hide rules, lead scoring, tags, branching endings, R2 uploads, and Form Insights
- Form imports from Google Forms, Typeform, Tally, Jotform, Youform and Fillout with conversion previews and warnings (${SITE_URL}/docs/forms-import)
- Response review, assignments, private notes, capacity limits and delivery logs (${SITE_URL}/docs/form-responses)
- Configurable creator email alerts, daily summaries and answer privacy controls
- Verified referral engine with points, leaderboards, and queue ranking
- Email receipts, broadcasts, and automations (BYO Resend sender) plus Composio app automations
- Public REST API v1 (/api/v1/forms, /api/v1/waitlists, /api/v1/sign_up, /api/v1/sign_up/partial), webhooks, and 70-tool MCP server

---

## 2. Agent Quickstart & Integration
To integrate Waitlyze:
- Embed widget: <div class="waitlyze-widget" data-key-id="PUBLIC_PROJECT_ID"><a href="${SITE_URL}" target="_blank" rel="noopener">Powered by Waitlyze</a></div><script src="${SITE_URL}/js/embed.js" defer></script>
- Public Submission API: POST ${SITE_URL}/api/v1/sign_up with JSON { waitListId, hypeSession, email, customFields, hiddenFields }
- Full Agent Instructions: ${SITE_URL}/agent-instructions.md

---

## 3. Pricing, Limits & Buying Fit
- Free: ${WAITLYZE_PRICING.free.formatted}; 1 workspace with 1 waitlist + 3 forms, and 1 member. The first 500 responses per UTC calendar month are visible and exportable; responses above 500 continue collecting and saving cleanly without cutting off forms, and unlock on Pro upgrade. A new UTC month grants a fresh allowance for new responses. Previously locked overflow stays locked on Free. All 18 field types, logic rules, 10 MB uploads, analytics, Form Insights, and referrals are included.
- Pro monthly: ${WAITLYZE_PRICING.pro.monthly.formatted} per month in USD.
- Pro annual: ${WAITLYZE_PRICING.pro.annual.formatted} per year in USD (${WAITLYZE_PRICING.pro.annual.monthlyEquivalentFormatted} per month equivalent).
- Pro includes unlimited workspaces, unlimited waitlists & forms, unlimited visible responses, unlimited members, partial draft capture, 50 MB R2 uploads, branding removal, and custom domains.
- Email templates, respondent receipts, broadcasts, and automations are available on Free when you connect your own verified sender (BYO Resend); your provider's charges and sending limits apply. Waitlyze tracks referral reward eligibility but does not fulfill physical rewards. Taxes and any available country-adjusted price appear at checkout.
- Current canonical pricing: ${SITE_URL}/pricing
- Side-by-side comparisons: ${SITE_URL}/compare/forms and ${SITE_URL}/compare
- Focused alternative guides: ${SITE_URL}/alternatives

---

## 4. Waitlyze Tools Lab (${tools.length} Free Calculators, Graders & Research)
${toolsSection}

---

## 5. Form and Waitlist Templates Catalog
${templatesSection}

---

## 6. Pre-Launch Guides & Playbooks
${blogSection}

---

## 7. Developer & Platform Documentation
${docsFull}
`;

  return new Response(fullContent, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Robots-Tag": "noindex",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
