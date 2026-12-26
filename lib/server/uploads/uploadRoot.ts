import { mkdir, stat } from "node:fs/promises";
import path from "node:path";

/**
 * Directory for persisted user uploads (Cloudron localstorage mount in prod).
 * When unset, upload routes return `server_misconfigured`.
 */
export function getUploadRootFromEnv(): string | null {
  const raw = process.env.UPLOAD_ROOT?.trim();
  if (!raw) return null;
  return path.resolve(raw);
}

/**
 * Why files cannot be deleted now, or null. Ask before a delete: without the
 * folder (a wrong path, a volume not mounted) every file looks deleted already.
 */
export async function uploadRootProblem(): Promise<string | null> {
  const root = getUploadRootFromEnv();
  if (!root) return "UPLOAD_ROOT is not set";
  const folder = await stat(root).catch(() => null);
  return folder?.isDirectory()
    ? null
    : "UPLOAD_ROOT names a folder that is not there";
}

export async function ensureUploadRootExists(root: string): Promise<void> {
  await mkdir(root, { recursive: true });
}
