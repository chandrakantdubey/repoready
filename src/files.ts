import { constants } from "node:fs";
import { lstat, open } from "node:fs/promises";
import path from "node:path";

export async function readRegularTextFile(root: string, relativePath: string): Promise<string | undefined> {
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
    return await handle.readFile("utf8");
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
