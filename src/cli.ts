#!/usr/bin/env node
import path from "node:path";
import { fileURLToPath } from "node:url";
import { renderText, writeGitHubReport } from "./reporters.js";
import { scanWorkspace } from "./scan.js";

type OutputFormat = "text" | "json" | "github";

function help(): string {
  return [
    "RepoReady — evidence-first local setup diagnostics",
    "",
    "Usage:",
    "  repoready scan [--root <path>] [--format text|json|github] [--strict]",
    "  repoready --help",
    "  repoready --version",
    "",
    "Default scans are read-only. They do not run project scripts or start containers.",
    "The .env file is never read; .env.example variable values are not reported.",
  ].join("\n");
}

function parseArgs(args: string[]): { root: string; format: OutputFormat; strict: boolean } {
  let root = process.cwd();
  let format: OutputFormat = "text";
  let strict = false;

  for (let index = 0; index < args.length; index += 1) {
    const value = args[index];
    if (value === "--root") {
      const next = args[index + 1];
      if (!next) throw new Error("--root requires a path");
      root = path.resolve(next);
      index += 1;
    } else if (value === "--format") {
      const next = args[index + 1];
      if (next !== "text" && next !== "json" && next !== "github") {
        throw new Error("--format must be one of: text, json, github");
      }
      format = next;
      index += 1;
    } else if (value === "--strict") {
      strict = true;
    } else {
      throw new Error(`Unknown argument: ${value ?? ""}`);
    }
  }

  return { root, format, strict };
}

async function run(): Promise<number> {
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) {
    process.stdout.write(`${help()}\n`);
    return 0;
  }
  if (args.includes("--version")) {
    process.stdout.write("0.1.0\n");
    return 0;
  }

  const [command, ...options] = args;
  if (command !== "scan") {
    process.stderr.write(`${help()}\n`);
    return 2;
  }

  const parsed = parseArgs(options);
  const result = await scanWorkspace({ root: parsed.root });

  if (parsed.format === "json") {
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  } else if (parsed.format === "github") {
    await writeGitHubReport(result);
    if (!process.env.GITHUB_STEP_SUMMARY) process.stdout.write(`${renderText(result)}\n`);
  } else {
    process.stdout.write(`${renderText(result)}\n`);
  }

  const blocking = parsed.strict
    ? result.findings.some((finding) => finding.severity === "warning" || finding.severity === "error")
    : result.findings.some((finding) => finding.severity === "error");
  return blocking ? 1 : 0;
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : "";
const thisPath = fileURLToPath(import.meta.url);
if (invokedPath === thisPath) {
  run().then((code) => {
    process.exitCode = code;
  }).catch((error: unknown) => {
    const message = error instanceof Error ? error.message : "Unknown error";
    process.stderr.write(`RepoReady failed: ${message}\n`);
    process.exitCode = 2;
  });
}
