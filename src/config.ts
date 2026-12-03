import { parse as parseToml } from "smol-toml";
import { readRegularTextFile } from "./files.js";
import { isSuppressibleFindingCode } from "./finding-codes.js";
import type { Finding } from "./types.js";

export interface EnvironmentPolicy {
  required: Map<string, string>;
  optional: Map<string, string>;
  ignored: Set<string>;
}

export interface FindingSuppression {
  code: string;
  file: string;
  reason: string;
}

export interface RepoReadyConfigResult {
  present: boolean;
  policy: EnvironmentPolicy;
  suppressions: FindingSuppression[];
  finding?: Finding;
}

export function environmentNameKey(name: string): string {
  return process.platform === "win32" ? name.toUpperCase() : name;
}

const emptyPolicy = (): EnvironmentPolicy => ({ required: new Map(), optional: new Map(), ignored: new Set() });

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function invalidConfig(detail: string): Finding {
  return {
    code: "REPOREADY_CONFIG_INVALID",
    severity: "error",
    title: "RepoReady configuration is invalid",
    detail,
    evidence: ".repoready.toml could not be validated against configuration versions 1 or 2.",
    recommendation: "Correct .repoready.toml to the documented version 1 or version 2 format, then rerun RepoReady.",
    file: ".repoready.toml",
  };
}

function parseSuppressions(value: unknown): FindingSuppression[] | undefined {
  if (value === undefined) return [];
  if (!Array.isArray(value)) return undefined;

  const suppressions: FindingSuppression[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    if (!isRecord(item) || Object.keys(item).some((key) => !["code", "file", "reason"].includes(key))) return undefined;
    if (Object.keys(item).length !== 3) return undefined;

    const { code, file, reason } = item;
    if (typeof code !== "string" || !isSuppressibleFindingCode(code)) return undefined;
    if (typeof file !== "string" || !/^[A-Za-z0-9._-]+$/.test(file) || file === "." || file === "..") return undefined;
    if (typeof reason !== "string" || reason.trim().length === 0 || reason.length > 500) return undefined;

    const key = `${code}\0${file}`;
    if (seen.has(key)) return undefined;
    seen.add(key);
    suppressions.push({ code, file, reason: reason.trim() });
  }
  return suppressions;
}

function parseNameList(environment: Record<string, unknown>, key: string): Map<string, string> | undefined {
  const value = environment[key];
  if (value === undefined) return new Map();
  if (!Array.isArray(value) || !value.every((item) => typeof item === "string" && /^[A-Za-z_][A-Za-z0-9_]*$/.test(item))) {
    return undefined;
  }
  const names = new Map<string, string>();
  for (const name of value as string[]) {
    const key = environmentNameKey(name);
    if (names.has(key)) return undefined;
    names.set(key, name);
  }
  return names;
}

export async function readRepoReadyConfig(root: string, onTooLarge?: () => void): Promise<RepoReadyConfigResult> {
  const text = await readRegularTextFile(root, ".repoready.toml", onTooLarge);
  if (text === undefined) return { present: false, policy: emptyPolicy(), suppressions: [] };

  let parsed: unknown;
  try {
    parsed = parseToml(text);
  } catch {
    return { present: true, policy: emptyPolicy(), suppressions: [], finding: invalidConfig("The file is not valid TOML.") };
  }

  if (!isRecord(parsed) || (parsed.version !== 1 && parsed.version !== 2)) {
    return { present: true, policy: emptyPolicy(), suppressions: [], finding: invalidConfig("The top-level version must be the integer 1 or 2.") };
  }
  const version = parsed.version;
  const topLevelKeys = version === 1 ? ["version", "environment"] : ["version", "environment", "suppressions"];
  if (Object.keys(parsed).some((key) => !topLevelKeys.includes(key))) {
    return { present: true, policy: emptyPolicy(), suppressions: [], finding: invalidConfig("This configuration version contains an unknown top-level key.") };
  }

  const rawEnvironment = parsed.environment;
  if (rawEnvironment !== undefined && !isRecord(rawEnvironment)) {
    return { present: true, policy: emptyPolicy(), suppressions: [], finding: invalidConfig("environment must be a TOML table.") };
  }
  const environment = rawEnvironment ?? {};
  if (Object.keys(environment).some((key) => !["required", "optional", "ignore"].includes(key))) {
    return { present: true, policy: emptyPolicy(), suppressions: [], finding: invalidConfig("environment supports only required, optional, and ignore lists.") };
  }

  const required = parseNameList(environment, "required");
  const optional = parseNameList(environment, "optional");
  const ignored = parseNameList(environment, "ignore");
  if (!required || !optional || !ignored) {
    return { present: true, policy: emptyPolicy(), suppressions: [], finding: invalidConfig("Each environment policy must be a list of unique variable names.") };
  }

  const allNames = [...required.keys(), ...optional.keys(), ...ignored.keys()];
  if (new Set(allNames).size !== allNames.length) {
    return { present: true, policy: emptyPolicy(), suppressions: [], finding: invalidConfig("A variable name cannot appear in more than one policy list.") };
  }

  const suppressions = parseSuppressions(parsed.suppressions);
  if (!suppressions) {
    return { present: true, policy: emptyPolicy(), suppressions: [], finding: invalidConfig("Each suppression must identify one known warning or info code, one root-level file, and a unique non-empty reason.") };
  }

  return { present: true, policy: { required, optional, ignored: new Set(ignored.keys()) }, suppressions };
}
