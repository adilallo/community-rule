import { spawn } from "node:child_process";
import os from "node:os";
import { PDF_LIMITS } from "./onePdfAtATime";
import type { RulePdfInput } from "./rulePdf";

/** The image has the bundle and no TypeScript. Both start from the app's folder. */
const script = () =>
  process.env.NODE_ENV === "production"
    ? ["make-rule-pdf.bundle.cjs"]
    : ["--import", "tsx", "scripts/make-rule-pdf.ts"];

/** An error's own words can quote the Rule, so only its kind and place are kept. */
function crash(stderr: string): string {
  const parts = [
    /heap out of memory/,
    /^\w*Error\b/m,
    /^ {4}at \S.*:\d+:\d+\)?$/m,
  ].map((part) => part.exec(stderr)?.[0].trim());
  return parts.filter(Boolean).join(" ");
}

const isWhole = (pdf: Buffer) =>
  pdf.subarray(0, 5).toString("latin1") === "%PDF-" &&
  pdf.subarray(-8).toString("latin1").trimEnd().endsWith("%%EOF");

/**
 * Makes the PDF in a process that ends with it: the app would keep the memory,
 * and its pages would wait. Call it inside `onePdfAtATime`. It settles only
 * once the process has ended, also when `signal` or the time limit stops it.
 */
export function makeRulePdfInOwnProcess(
  input: RulePdfInput,
  signal?: AbortSignal,
): Promise<Uint8Array<ArrayBuffer>> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, script(), {
      // Nothing else of the app's: this process needs no secrets.
      env: {
        NODE_ENV: process.env.NODE_ENV,
        MALLOC_ARENA_MAX: process.env.MALLOC_ARENA_MAX,
        MALLOC_MMAP_THRESHOLD_: process.env.MALLOC_MMAP_THRESHOLD_,
      },
      stdio: ["ignore", "pipe", "pipe", "ipc"],
      signal,
      timeout: PDF_LIMITS.pdfMs,
      killSignal: "SIGKILL",
    });
    // A process that did not start may send no "close". Others always do.
    child.on("error", (err) => {
      if (!child.pid) reject(err);
    });
    if (!child.pid) return;
    try {
      // From here and at once, so every thread it starts has it too.
      os.setPriority(child.pid, os.constants.priority.PRIORITY_BELOW_NORMAL);
    } catch {
      // Pages are only slower meanwhile.
    }

    const parts: Buffer[] = [];
    let stderr = "";
    child.stdout.on("data", (part: Buffer) => parts.push(part));
    child.stderr.setEncoding("utf8").on("data", (text: string) => {
      stderr += text;
    });
    child.on("close", (code, killedBy) => {
      const pdf = Buffer.concat(parts);
      if (code === 0 && isWhole(pdf)) return resolve(pdf);
      const why = signal?.aborted
        ? "was not needed any more"
        : child.killed
          ? "took too long"
          : code === 0
            ? "gave no whole PDF"
            : `ended with ${killedBy ?? code} ${crash(stderr)}`.trimEnd();
      reject(new Error(`The PDF process ${why}`));
    });
    // When it has ended before reading this, "close" says why.
    child.send(input, () => {});
  });
}
