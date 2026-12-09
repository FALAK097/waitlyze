import { execFileSync } from "node:child_process";
import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { SKILL_MARKDOWN } from "../src/lib/agent-skill.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const readJson = async (path) => JSON.parse(await readFile(resolve(root, path), "utf8"));
const product = await readJson("package.json");
const openai = await readJson("openai-plugin/plugin.json");
const registry = await readJson("server.json");
const submission = await readJson("submission-manifest.json");
if (openai.version !== product.version || registry.version !== product.version) {
  throw new Error("Align product, OpenAI plugin, and MCP registry versions before packaging.");
}
const skill = await readFile(resolve(root, "SKILL.md"), "utf8");
if (skill !== SKILL_MARKDOWN) {
  throw new Error("Sync the served agent skill with SKILL.md before packaging.");
}
const output = resolve(process.argv[2] || `/tmp/waitlyze-agent-distribution-${product.version}`);
// Refuse to merge into an old upload directory: stale files must not enter a package.
await mkdir(output);
const saveJson = async (path, value) => {
  await mkdir(resolve(output, path, ".."), { recursive: true });
  await writeFile(resolve(output, path), `${JSON.stringify(value, null, 2)}\n`);
};
await cp(resolve(root, "openai-plugin"), resolve(output, "openai"), { recursive: true });
await cp(resolve(root, "server.json"), resolve(output, "server.json"));
await cp(resolve(root, "submission-manifest.json"), resolve(output, "submission-manifest.json"));
await saveJson("claude/.claude-plugin/marketplace.json", {
  name: "waitlyze-agents",
  owner: { name: "Falak Gala", email: submission.product.contact_email },
  plugins: [{ name: "waitlyze", source: "./plugins/waitlyze" }],
});
await saveJson("claude/plugins/waitlyze/.claude-plugin/plugin.json", {
  name: "waitlyze",
  version: product.version,
  description: "Build waitlists, inspect referrals and analytics, and prepare launch campaigns.",
  author: { name: "Falak Gala", email: submission.product.contact_email },
  homepage: submission.product.url,
  repository: submission.agent_and_mcp.github_repo,
  license: "MIT",
});
await saveJson("claude/plugins/waitlyze/.mcp.json", {
  waitlyze: { type: "http", url: submission.agent_and_mcp.mcp_endpoint },
});
for (const dir of ["claude/plugins/waitlyze/skills/waitlyze", "skill/waitlyze"]) {
  await mkdir(resolve(output, dir), { recursive: true });
  await writeFile(resolve(output, dir, "SKILL.md"), skill);
}
await writeFile(
  resolve(output, "claude/README.md"),
  "# Waitlyze for Claude Code\n\nAdd this directory as a local plugin marketplace, then install waitlyze@waitlyze-agents. The package provides a remote HTTP MCP server and the Waitlyze skill. Complete OAuth in your browser. This is a self-distributed package, not a claim of Anthropic directory approval.\n",
);
const archives = [
  ["openai", `waitlyze-openai-${product.version}.zip`],
  ["claude", `waitlyze-claude-${product.version}.zip`],
  ["skill", `waitlyze-skill-${product.version}.zip`],
];
for (const [directory, name] of archives) {
  execFileSync("zip", ["-qr", resolve(output, name), "."], { cwd: resolve(output, directory) });
}
console.log(
  JSON.stringify(
    { output, version: product.version, archives: archives.map(([, name]) => name) },
    null,
    2,
  ),
);
