import { isValidUploadFileId } from "./uploadConstants";

const UPLOAD_PATH_RE =
  /\/api\/uploads\/([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})/gi;

/** UUID stems referenced as `/api/uploads/{id}` inside JSON. */
export function extractUploadIdsFromUnknown(value: unknown): string[] {
  let text: string;
  try {
    text = JSON.stringify(value ?? null);
  } catch {
    return [];
  }
  const ids = new Set<string>();
  for (const match of text.matchAll(UPLOAD_PATH_RE)) {
    const id = match[1]?.toLowerCase();
    if (id && isValidUploadFileId(id)) ids.add(id);
  }
  return [...ids];
}
