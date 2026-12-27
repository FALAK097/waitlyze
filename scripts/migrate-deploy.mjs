import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const wranglerBin = resolve(
  "node_modules",
  ".bin",
  process.platform === "win32" ? "wrangler.cmd" : "wrangler",
);
const command = existsSync(wranglerBin) ? wranglerBin : "wrangler";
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

  const result = spawnSync(command, args, {
    stdio: "inherit",
    shell: process.platform === "win32",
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
