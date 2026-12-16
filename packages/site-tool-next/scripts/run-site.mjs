#!/usr/bin/env node
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const pkgRoot = resolve(__dirname, "..");
const toolId = process.argv[2] || "humanizer";
const port = process.argv[3] || "3011";

// Caller cwd is frontend/site-apps/<name>/app
const siteEnv = resolve(process.cwd(), ".env.local");
const env = {
  ...process.env,
  NEXT_PUBLIC_TOOL_ID: toolId,
  PORT: String(port),
  NEXT_DIST_DIR: `.next-${toolId}`,
};

if (existsSync(siteEnv)) {
  for (const line of readFileSync(siteEnv, "utf8").split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) env[m[1]] = m[2];
  }
}

env.NEXT_PUBLIC_TOOL_ID = toolId;

const nextBin = join(pkgRoot, "node_modules", "next", "dist", "bin", "next");
const bin = existsSync(nextBin) ? nextBin : "next";

const child = spawn(bin, ["dev", "-p", String(port), "-H", "127.0.0.1"], {
  cwd: pkgRoot,
  env,
  stdio: "inherit",
  shell: process.platform === "win32",
});

child.on("exit", (code) => process.exit(code ?? 0));
