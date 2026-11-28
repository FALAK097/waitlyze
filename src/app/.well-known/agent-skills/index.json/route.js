import { createHash } from "node:crypto";

import { SKILL_MARKDOWN } from "@/lib/agent-skill.mjs";

// Agent Skills Discovery index (v0.2.0,
// https://github.com/cloudflare/agent-skills-discovery-rfc). The digest is
// computed over the exact bytes this deployment serves at
// /.well-known/agent-skills/waitlyze/SKILL.md, so it can never drift. The
// description is taken from the skill's own frontmatter, as the spec requires
// the index description to match it.
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function GET() {
  const digest = createHash("sha256").update(SKILL_MARKDOWN).digest("hex");
  const description =
    SKILL_MARKDOWN.match(/^description:\s*(.+)$/m)?.[1]?.trim() ??
    "Connect an AI coding agent to Waitlyze.";

  const index = {
    $schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
    skills: [
      {
        name: "waitlyze",
        type: "skill-md",
        description,
        url: "/.well-known/agent-skills/waitlyze/SKILL.md",
        digest: `sha256:${digest}`,
      },
    ],
  };

  return new Response(JSON.stringify(index, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=3600",
      ...CORS_HEADERS,
    },
  });
}

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}
