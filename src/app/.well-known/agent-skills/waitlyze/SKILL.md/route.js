import { SKILL_MARKDOWN } from "@/lib/agent-skill.mjs";

// The Waitlyze agent skill, served per the Agent Skills Discovery spec
// (https://github.com/cloudflare/agent-skills-discovery-rfc) at the
// conventional /.well-known/agent-skills/{name}/SKILL.md path.
export async function GET() {
  return new Response(SKILL_MARKDOWN, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
      "Access-Control-Allow-Origin": "*",
    },
  });
}

export async function HEAD() {
  return new Response(null, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Length": String(Buffer.byteLength(SKILL_MARKDOWN)),
      "Cache-Control": "public, max-age=86400",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
