import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

/** Runs the command of the Dockerfile, so a test sees what the image runs. */
export async function buildAsInTheImage(
  script: string,
  bundle: string,
  folder: string,
): Promise<string> {
  const start = `RUN ./node_modules/.bin/esbuild ${script} `;
  const command = (await readFile("Dockerfile", "utf8"))
    .split(/(?<!\\)\n/)
    .find((each) => each.startsWith(start));
  const outfile = `--outfile=${bundle}`;
  if (!command?.includes(outfile)) throw new Error(`No command for ${bundle}`);
  const file = path.join(folder, bundle);
  await promisify(execFile)("sh", [
    "-c",
    command.slice("RUN ".length).replace(outfile, () => `--outfile="${file}"`),
  ]);
  return file;
}
