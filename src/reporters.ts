import { appendFile } from "node:fs/promises";
import type { Finding, ScanResult } from "./types.js";

function location(finding: Finding): string {
  if (!finding.file) return "";
  return finding.line === undefined ? finding.file : `${finding.file}:${finding.line}`;
}

export function renderText(result: ScanResult): string {
  const lines = [
    `RepoReady scan: ${result.root}`,
    `Detected: ${result.detectedProjects.length ? result.detectedProjects.join(", ") : "no supported project"}`,
    `Findings: ${result.summary.error} error(s), ${result.summary.warning} warning(s), ${result.summary.info} info`,
    "",
  ];

  if (result.findings.length === 0) lines.push("No setup issues found by the enabled checks.");
  for (const finding of result.findings) {
    const where = location(finding);
    lines.push(`[${finding.severity.toUpperCase()}] ${finding.code}: ${finding.title}`);
    if (where) lines.push(`  At: ${where}`);
    lines.push(`  ${finding.detail}`);
    lines.push(`  Evidence: ${finding.evidence}`);
    lines.push(`  Next: ${finding.recommendation}`);
    lines.push("");
  }
  return lines.join("\n").trimEnd();
}

export function renderMarkdown(result: ScanResult): string {
  const lines = [
    "## RepoReady environment scan",
    "",
    `**Detected:** ${result.detectedProjects.length ? result.detectedProjects.join(", ") : "no supported project"}  `,
    `**Findings:** ${result.summary.error} error(s), ${result.summary.warning} warning(s), ${result.summary.info} info`,
    "",
  ];
  if (result.findings.length === 0) lines.push("No setup issues found by the enabled checks.", "");

  for (const finding of result.findings) {
    const where = location(finding);
    lines.push(`### ${finding.severity.toUpperCase()}: ${finding.title}`);
    lines.push("");
    lines.push(finding.detail);
    lines.push("");
    lines.push(`- **Code:** \`${finding.code}\``);
    if (where) lines.push(`- **Location:** \`${where}\``);
    lines.push(`- **Evidence:** ${finding.evidence}`);
    lines.push(`- **Next step:** ${finding.recommendation}`);
    lines.push("");
  }
  return lines.join("\n");
}

function escapeCommandValue(value: string): string {
  return value.replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A");
}

function escapeCommandProperty(value: string): string {
  return escapeCommandValue(value).replaceAll(":", "%3A").replaceAll(",", "%2C");
}

export async function writeGitHubReport(result: ScanResult): Promise<void> {
  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (summaryPath) await appendFile(summaryPath, `${renderMarkdown(result)}\n`, "utf8");

  for (const finding of result.findings) {
    if (finding.severity === "info") continue;
    const properties = [
      ...(finding.file ? [`file=${escapeCommandProperty(finding.file)}`] : []),
      ...(finding.line === undefined ? [] : [`line=${finding.line}`]),
      `title=${escapeCommandProperty(finding.code)}`,
    ].join(",");
    const command = finding.severity === "error" ? "error" : "warning";
    process.stdout.write(`::${command} ${properties}::${escapeCommandValue(`${finding.title}: ${finding.detail}`)}\n`);
  }
}
