#!/usr/bin/env node
import { spawnSync } from "node:child_process";

const repo = "chandrakantdubey/repoready";
const labels = [
  ["core", "Core scanner behavior", "1D76DB"],
  ["integration", "External workflow or protocol integration", "5319E7"],
  ["docs", "Documentation and examples", "0075CA"],
  ["security", "Privacy, safety, or security work", "B60205"],
  ["release", "Packaging and release operations", "FBCA04"],
  ["research", "Discovery or standards review", "C2E0C6"],
  ["contest", "Build with Codex evidence and submission", "D876E3"],
];
const milestones = [
  ["Foundation", "Product contract, diagnostic accuracy, and quality baseline."],
  ["Integrations", "GitHub Actions, Codex MCP, and public demo/documentation."],
  ["Release", "Security review, npm package, live demo, and contest evidence."],
];

function gh(args) {
  const result = spawnSync("gh", args, { encoding: "utf8", maxBuffer: 2 * 1024 * 1024 });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error((result.stderr || result.stdout || "gh command failed").trim());
  return result.stdout.trim();
}

const existingMilestones = JSON.parse(gh(["api", `repos/${repo}/milestones?state=all&per_page=100`]));
for (const [title, description] of milestones) {
  if (existingMilestones.some((item) => item.title === title)) continue;
  gh(["api", "--method", "POST", `repos/${repo}/milestones`, "-f", `title=${title}`, "-f", `description=${description}`]);
  process.stdout.write(`Created milestone: ${title}\n`);
}

for (const [name, description, color] of labels) {
  gh(["label", "create", name, "--repo", repo, "--description", description, "--color", color, "--force"]);
  process.stdout.write(`Ensured label: ${name}\n`);
}
