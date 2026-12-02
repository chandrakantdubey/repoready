import { lstat, readFile } from "node:fs/promises";
import path from "node:path";

export async function readRegularTextFile(root: string, relativePath: string): Promise<string | undefined> {
  const absolutePath = path.resolve(root, relativePath);
  const rootPrefix = `${path.resolve(root)}${path.sep}`;
  if (absolutePath !== path.resolve(root) && !absolutePath.startsWith(rootPrefix)) return undefined;

  try {
    const info = await lstat(absolutePath);
    if (!info.isFile() || info.isSymbolicLink()) return undefined;
    return await readFile(absolutePath, "utf8");
  } catch {
    return undefined;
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
