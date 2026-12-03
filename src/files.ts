import { constants } from "node:fs";
import { lstat, open, realpath } from "node:fs/promises";
import path from "node:path";

export const MAX_METADATA_FILE_BYTES = 1_048_576;

export async function readRegularTextFile(
  root: string,
  relativePath: string,
  onTooLarge?: () => void,
): Promise<string | undefined> {
  if (await inspectWorkspacePath(root, relativePath, "file") !== "file") return undefined;
  const absolutePath = path.resolve(root, relativePath);
  const rootPrefix = `${path.resolve(root)}${path.sep}`;
  if (absolutePath !== path.resolve(root) && !absolutePath.startsWith(rootPrefix)) return undefined;

  let handle;
  try {
    const linkInfo = await lstat(absolutePath);
    if (!linkInfo.isFile() || linkInfo.isSymbolicLink()) return undefined;

    const noFollow = process.platform === "win32" ? 0 : constants.O_NOFOLLOW ?? 0;
    const nonBlocking = process.platform === "win32" ? 0 : constants.O_NONBLOCK ?? 0;
    handle = await open(absolutePath, constants.O_RDONLY | noFollow | nonBlocking);
    const openedInfo = await handle.stat();
    if (!openedInfo.isFile() || openedInfo.dev !== linkInfo.dev || openedInfo.ino !== linkInfo.ino) return undefined;
    if (openedInfo.size > MAX_METADATA_FILE_BYTES) {
      onTooLarge?.();
      return undefined;
    }

    const buffer = Buffer.alloc(MAX_METADATA_FILE_BYTES + 1);
    let totalBytes = 0;
    while (totalBytes < buffer.length) {
      const { bytesRead } = await handle.read(buffer, totalBytes, buffer.length - totalBytes, totalBytes);
      if (bytesRead === 0) break;
      totalBytes += bytesRead;
    }
    if (totalBytes > MAX_METADATA_FILE_BYTES) {
      onTooLarge?.();
      return undefined;
    }
    return buffer.subarray(0, totalBytes).toString("utf8");
  } catch {
    return undefined;
  } finally {
    await handle?.close().catch(() => {});
  }
}

export async function regularFileExists(root: string, relativePath: string): Promise<boolean> {
  const absolutePath = path.resolve(root, relativePath);
  const rootPrefix = `${path.resolve(root)}${path.sep}`;
  if (absolutePath !== path.resolve(root) && !absolutePath.startsWith(rootPrefix)) return false;

  try {
    const info = await lstat(absolutePath);
    return info.isFile() && !info.isSymbolicLink();
  } catch {
    return false;
  }
}

export type WorkspacePathStatus = "file" | "directory" | "missing" | "unavailable";

/** Inspect a workspace-relative path using lstat only; never follows a path symlink or reads file contents. */
export async function inspectWorkspacePath(
  root: string,
  relativePath: string,
  expected: "file" | "file-or-directory",
): Promise<WorkspacePathStatus> {
  if (path.isAbsolute(relativePath) || path.win32.isAbsolute(relativePath)) return "unavailable";

  let canonicalRoot: string;
  try {
    canonicalRoot = await realpath(root);
  } catch {
    return "unavailable";
  }

  const absolutePath = path.resolve(canonicalRoot, relativePath);
  const containedPath = path.relative(canonicalRoot, absolutePath);
  if (containedPath === "") return expected === "file" ? "missing" : "directory";
  if (
    containedPath === ".." ||
    containedPath.startsWith(`..${path.sep}`) ||
    path.isAbsolute(containedPath)
  ) {
    return "unavailable";
  }

  const segments = containedPath.split(path.sep).filter(Boolean);
  let currentPath = canonicalRoot;
  for (const [index, segment] of segments.entries()) {
    currentPath = path.join(currentPath, segment);
    let info;
    try {
      info = await lstat(currentPath);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      return code === "ENOENT" || code === "ENOTDIR" ? "missing" : "unavailable";
    }

    if (info.isSymbolicLink()) return "unavailable";
    const lastSegment = index === segments.length - 1;
    if (!lastSegment && !info.isDirectory()) return "missing";
    if (lastSegment) {
      if (info.isFile()) return "file";
      if (info.isDirectory()) return expected === "file-or-directory" ? "directory" : "missing";
      return "missing";
    }
  }

  return "unavailable";
}
