import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

function resolveWranglerEntry() {
  const wranglerPkgPath = resolve("node_modules", "wrangler", "package.json");
  if (!existsSync(wranglerPkgPath)) return null;
  const pkg = JSON.parse(readFileSync(wranglerPkgPath, "utf8"));
  const binRel = typeof pkg.bin === "string" ? pkg.bin : pkg.bin?.wrangler;
  if (!binRel) return null;
  const entry = resolve(dirname(wranglerPkgPath), binRel);
  return existsSync(entry) ? entry : null;
}

const wranglerEntry = resolveWranglerEntry();
if (!wranglerEntry) {
  console.error("Could not resolve Wrangler JS entry from node_modules/wrangler/package.json.");
  process.exit(1);
}
const args = ["d1", "migrations", "apply", "waitlyze-db", "--remote", ...process.argv.slice(2)];

let tempDir = null;
try {
  // Local .env defines a zone-scoped CLOUDFLARE_API_TOKEN for Custom Hostnames
  // without D1 permissions, which shadows Wrangler OAuth unless overridden.
  if (!process.env.CLOUDFLARE_API_TOKEN) {
    tempDir = mkdtempSync(join(tmpdir(), "waitlyze-wrangler-"));
    const emptyEnvPath = join(tempDir, ".env");
    writeFileSync(emptyEnvPath, "", "utf8");
    args.push("--env-file", emptyEnvPath);
  }

  const result = spawnSync(process.execPath, [wranglerEntry, ...args], {
    stdio: "inherit",
  });
  if (result.error) {
    console.error("Failed to run Wrangler:", result.error.message);
    process.exitCode = 1;
  } else {
    process.exitCode = result.status ?? 1;
  }
} finally {
  if (tempDir) {
    rmSync(tempDir, { recursive: true, force: true });
  }
}
