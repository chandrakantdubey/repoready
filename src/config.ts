import { parse as parseToml } from "smol-toml";
import { readRegularTextFile } from "./files.js";
import type { Finding } from "./types.js";

export interface EnvironmentPolicy {
  required: Map<string, string>;
  optional: Map<string, string>;
  ignored: Set<string>;
}

export interface RepoReadyConfigResult {
  present: boolean;
  policy: EnvironmentPolicy;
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
    evidence: ".repoready.toml could not be validated against configuration version 1.",
    recommendation: "Correct .repoready.toml to the documented version 1 format, then rerun RepoReady.",
    file: ".repoready.toml",
  };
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

export async function readRepoReadyConfig(root: string): Promise<RepoReadyConfigResult> {
  const text = await readRegularTextFile(root, ".repoready.toml");
  if (text === undefined) return { present: false, policy: emptyPolicy() };

  let parsed: unknown;
  try {
    parsed = parseToml(text);
  } catch {
    return { present: true, policy: emptyPolicy(), finding: invalidConfig("The file is not valid TOML.") };
  }

  if (!isRecord(parsed) || Object.keys(parsed).some((key) => !["version", "environment"].includes(key))) {
    return { present: true, policy: emptyPolicy(), finding: invalidConfig("Only the top-level version and environment keys are supported.") };
  }
  if (parsed.version !== 1) {
    return { present: true, policy: emptyPolicy(), finding: invalidConfig("The top-level version must be the integer 1.") };
  }

  const rawEnvironment = parsed.environment;
  if (rawEnvironment !== undefined && !isRecord(rawEnvironment)) {
    return { present: true, policy: emptyPolicy(), finding: invalidConfig("environment must be a TOML table.") };
  }
  const environment = rawEnvironment ?? {};
  if (Object.keys(environment).some((key) => !["required", "optional", "ignore"].includes(key))) {
    return { present: true, policy: emptyPolicy(), finding: invalidConfig("environment supports only required, optional, and ignore lists.") };
  }

  const required = parseNameList(environment, "required");
  const optional = parseNameList(environment, "optional");
  const ignored = parseNameList(environment, "ignore");
  if (!required || !optional || !ignored) {
    return { present: true, policy: emptyPolicy(), finding: invalidConfig("Each environment policy must be a list of unique variable names.") };
  }

  const allNames = [...required.keys(), ...optional.keys(), ...ignored.keys()];
  if (new Set(allNames).size !== allNames.length) {
    return { present: true, policy: emptyPolicy(), finding: invalidConfig("A variable name cannot appear in more than one policy list.") };
  }

  return { present: true, policy: { required, optional, ignored: new Set(ignored.keys()) } };
}
