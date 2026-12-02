#!/usr/bin/env node
import { open, readdir, readFile, unlink } from "node:fs/promises";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const repo = "chandrakantdubey/repoready";
const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const backlogDir = path.resolve(scriptDir, "../docs/backlog");
const issueMetadata = {
  "issue-01.md": { labels: ["core", "research"], milestone: "Foundation" },
  "issue-02.md": { labels: ["core"], milestone: "Foundation" },
  "issue-03.md": { labels: ["core"], milestone: "Foundation" },
  "issue-04.md": { labels: ["core"], milestone: "Foundation" },
  "issue-05.md": { labels: ["core", "security"], milestone: "Foundation" },
  "issue-06.md": { labels: ["core", "security"], milestone: "Foundation" },
  "issue-07.md": { labels: ["integration", "security"], milestone: "Integrations" },
  "issue-08.md": { labels: ["integration", "security"], milestone: "Integrations" },
  "issue-09.md": { labels: ["docs", "integration"], milestone: "Integrations" },
  "issue-10.md": { labels: ["core"], milestone: "Foundation" },
  "issue-11.md": { labels: ["core"], milestone: "Foundation" },
  "issue-12.md": { labels: ["release", "security"], milestone: "Release" },
  "issue-13.md": { labels: ["contest"], milestone: "Release" },
  "issue-14.md": { labels: ["security"], milestone: "Foundation" },
};

function runGh(args) {
  const result = spawnSync("gh", args, { encoding: "utf8", maxBuffer: 2 * 1024 * 1024 });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error((result.stderr || result.stdout || "gh command failed").trim());
  return result.stdout.trim();
}

const lockPath = path.join(backlogDir, ".create-issues.lock");
let lockHandle;
try {
  lockHandle = await open(lockPath, "wx");
} catch {
  throw new Error("Issue synchronization is already running (or a stale lock exists): docs/backlog/.create-issues.lock");
}

try {
  const existing = JSON.parse(runGh(["issue", "list", "--repo", repo, "--state", "all", "--limit", "200", "--json", "body"]));
  const existingBodies = new Set(existing.map((item) => item.body ?? ""));
  const files = (await readdir(backlogDir)).filter((name) => /^issue-\d+\.md$/.test(name)).sort();

  for (const name of files) {
    const file = path.join(backlogDir, name);
    const body = await readFile(file, "utf8");
    const marker = body.match(/<!-- repo-issue-key: ([a-z0-9-]+) -->/);
    const title = body.match(/^# (.+)$/m)?.[1];
    if (!marker || !title) throw new Error(`${name} needs an issue marker and a level-one title`);
    if ([...existingBodies].some((item) => item.includes(marker[0]))) {
      process.stdout.write(`Skipped existing ${marker[1]}\n`);
      continue;
    }
    const metadata = issueMetadata[name];
    const args = ["issue", "create", "--repo", repo, "--title", title, "--body-file", file];
    if (metadata?.labels.length) args.push("--label", metadata.labels.join(","));
    if (metadata?.milestone) args.push("--milestone", metadata.milestone);
    const url = runGh(args);
    process.stdout.write(`Created ${marker[1]}: ${url}\n`);
    existingBodies.add(body);
  }
} finally {
  await lockHandle.close();
  await unlink(lockPath);
}
