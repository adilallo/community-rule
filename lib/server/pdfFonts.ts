import { readFile } from "node:fs/promises";
import path from "node:path";

/** Reads a PDF font from the files the site also serves at `/fonts/pdf`. */
export async function readPdfFont(file: string): Promise<Uint8Array> {
  return new Uint8Array(
    await readFile(
      path.join(process.cwd(), "public", "fonts", "pdf", `${file}.woff`),
    ),
  );
}
