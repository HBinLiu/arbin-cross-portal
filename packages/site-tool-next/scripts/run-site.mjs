#!/usr/bin/env node
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const pkgRoot = resolve(__dirname, "..");
const repoRoot = resolve(pkgRoot, "../..");

/** CLI accepts kebab (tone-shift) or snake (tone_shift) */
const raw = process.argv[2] || "humanizer";
const kebab = raw.replace(/_/g, "-");
const TOOL_IDS = {
  humanizer: "humanizer",
  detector: "detector",
  "tone-shift": "tone_shift",
  summarizer: "summarizer",
  "seo-meta": "seo_meta",
};
const nextToolId = TOOL_IDS[kebab] || kebab.replace(/-/g, "_");
const port = process.argv[3] || "3011";

function loadEnvFile(path, into) {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) into[m[1]] = m[2];
  }
}

const env = { ...process.env };
loadEnvFile(join(repoRoot, "frontend/site-apps", kebab, ".env.local"), env);
loadEnvFile(join(pkgRoot, `.env.${kebab}.local`), env);
loadEnvFile(join(pkgRoot, `.env.${nextToolId}.local`), env);

env.NEXT_PUBLIC_TOOL_ID = nextToolId;
env.PORT = String(port);
env.NEXT_DIST_DIR = `.next-${nextToolId}`;

const nextBin = join(pkgRoot, "node_modules", "next", "dist", "bin", "next");
const bin = existsSync(nextBin) ? nextBin : "next";

const child = spawn(bin, ["dev", "-p", String(port), "-H", "127.0.0.1"], {
  cwd: pkgRoot,
  env,
  stdio: "inherit",
  shell: process.platform === "win32",
});

child.on("exit", (code) => process.exit(code ?? 0));
