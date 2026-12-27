/**
 * List the files in UPLOAD_ROOT that have no row in "Upload", with their size
 * and date. Only reads: it deletes and changes nothing.
 *
 * Usage (from repo root):
 *   node --env-file=.env --import tsx scripts/list-files-without-record.ts
 */
import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { KNOWN_EXTENSIONS } from "../lib/server/uploads/resolveUploadedFile";
import { isValidUploadFileId } from "../lib/server/uploads/uploadConstants";
import {
  getUploadRootFromEnv,
  uploadRootProblem,
} from "../lib/server/uploads/uploadRoot";

/** An upload writes its file before its row. */
const STILL_SAVING_MS = 60 * 60 * 1000;

const prisma = new PrismaClient();

const isUploadName = ({ name, ext }: path.ParsedPath) =>
  isValidUploadFileId(name) &&
  (KNOWN_EXTENSIONS as readonly string[]).includes(ext);

async function main() {
  const root = getUploadRootFromEnv();
  const problem = await uploadRootProblem();
  if (!root || problem) throw new Error(problem ?? "UPLOAD_ROOT is not set");

  const names = (await readdir(root)).sort();
  const uploads = names.filter((name) => isUploadName(path.parse(name)));
  const rows = await prisma.upload.findMany({ select: { id: true } });
  const recorded = new Set(rows.map((row) => row.id.toLowerCase()));

  let count = 0;
  let total = 0;
  for (const name of uploads) {
    const id = path.parse(name).name.toLowerCase();
    if (recorded.has(id)) continue;
    // The app keeps running: the file can be gone by now.
    const file = await stat(path.join(root, name)).catch(() => null);
    if (!file || Date.now() - file.mtimeMs < STILL_SAVING_MS) continue;
    count += 1;
    total += file.size;
    console.log(`${id}  ${file.size} bytes  ${file.mtime.toISOString()}`);
  }
  console.log(`Files without a record: ${count}, ${total} bytes in all`);
  console.log(`Other names in the folder: ${names.length - uploads.length}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
