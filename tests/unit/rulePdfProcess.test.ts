import type { ChildProcess } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, rm, symlink } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

/** What runs in place of the script. Its options stay the real ones. */
const stand = vi.hoisted(() => ({
  command: null as string | null,
  args: null as string[] | null,
}));
const started = vi.hoisted(() => [] as ChildProcess[]);

vi.mock("node:child_process", async (importOriginal) => {
  const real = await importOriginal<typeof import("node:child_process")>();
  const spawn = (command: string, args: string[], options: object) => {
    const child = real.spawn(
      stand.command ?? command,
      stand.args ?? args,
      options,
    );
    started.push(child);
    return child;
  };
  return { ...real, default: { ...real, spawn }, spawn };
});

import { PDF_LIMITS } from "../../lib/server/onePdfAtATime";
import type { RulePdfInput } from "../../lib/server/rulePdf";
import { makeRulePdfInOwnProcess } from "../../lib/server/rulePdfProcess";
import { buildAsInTheImage } from "../utils/imageBundle";

const BUNDLE = "make-rule-pdf.bundle.cjs";
const WORDS = "Maya keeps the shed key";
const { pdfMs } = PDF_LIMITS;

let folder = "";
let input: RulePdfInput;

/** Two PDFs of one Rule differ in the second they were made. */
const withoutTime = (pdf: Uint8Array) =>
  Buffer.from(pdf)
    .toString("latin1")
    .replace(/\(D:\d+Z\)|<xmp:CreateDate>.*/g, "")
    .replace(/\/ID \[.*\]/, "");

/** Takes seconds to make, and is more than one read from the channel. */
function longInput(): RulePdfInput {
  const entry = { title: "Tools", body: "We share our tools. ".repeat(20_000) };
  const sections = [{ categoryName: "Values", entries: [entry] }];
  return { ...input, rule: { ...input.rule, document: { sections } } };
}

const isGone = ({ pid }: ChildProcess) => {
  try {
    process.kill(pid!, 0);
    return false;
  } catch {
    return true;
  }
};

const runs = (code: string, ...flags: string[]) => {
  stand.args = [...flags, "--eval", code];
};
const RUNS_ON = "setInterval(() => {}, 1000); process.on('message', () => {});";

beforeAll(async () => {
  folder = await mkdtemp(path.join(os.tmpdir(), "rule-pdf-"));
  const logoPath = path.join(folder, "logo.webp");
  await sharp({
    create: { width: 60, height: 20, channels: 3, background: "#123456" },
  })
    .webp()
    .toFile(logoPath);
  input = {
    rule: {
      id: "rule-1",
      title: "Garden Norms",
      summary: "We share tools.\u2028نتشارك الأدوات",
      document: {
        communityAvatarUrl: "/api/uploads/logo",
        sections: [
          {
            categoryName: "Values",
            entries: [
              { title: "Solidarity", body: `${WORDS}. 我们共享工具 🌱` },
            ],
          },
        ],
      },
      finishedAt: new Date("2026-11-08T00:00:00.000Z"),
      agreementRecorded: true,
      agreementDate: "2026-11-07",
    },
    origin: "https://x.test",
    logoPath,
  };
});

afterAll(() => rm(folder, { recursive: true, force: true }));

beforeEach(() => {
  started.length = 0;
});

afterEach(() => {
  stand.command = null;
  stand.args = null;
  PDF_LIMITS.pdfMs = pdfMs;
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  for (const child of started) child.kill("SIGKILL");
});

describe("a PDF from its own process", () => {
  it("is the same from the script and from the image's bundle", async () => {
    const fromScript = withoutTime(await makeRulePdfInOwnProcess(input));
    expect(fromScript).toContain("/DCTDecode");
    expect(started).toHaveLength(1);

    const outfile = await buildAsInTheImage(
      "scripts/make-rule-pdf.ts",
      BUNDLE,
      folder,
    );
    // Without its own database client: it has no address to use it with.
    expect(await readFile(outfile, "utf8")).not.toContain("@prisma/client");
    for (const name of ["node_modules", "public"])
      await symlink(path.resolve(name), path.join(folder, name));
    vi.spyOn(process, "cwd").mockReturnValue(folder);
    const fromBundle = withoutTime(await makeRulePdfInOwnProcess(input));
    expect(started[1]!.spawnargs.slice(1)).toEqual([BUNDLE]);
    expect(fromBundle === fromScript).toBe(true);
  }, 60_000);

  it.each(["", ".next/standalone"])(
    "comes from the script in a production build without the bundle: ./%s",
    async (place) => {
      vi.stubEnv("NODE_ENV", "production");
      vi.spyOn(process, "cwd").mockReturnValue(path.resolve(place));
      const pdf = Buffer.from(await makeRulePdfInOwnProcess(input));
      expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
      expect(started[0]!.spawnargs).toContain("scripts/make-rule-pdf.ts");
    },
    20_000,
  );

  it("gets none of the app's settings but those for memory", async () => {
    vi.stubEnv("SESSION_SECRET", "not for a PDF");
    vi.stubEnv("MALLOC_ARENA_MAX", "2");
    vi.stubEnv("MALLOC_MMAP_THRESHOLD_", "131072");
    runs(`process.once("message", () => process.stdout.write(
      "%PDF-" + Object.keys(process.env) + "%%EOF", () => process.exit()))`);
    const names = Buffer.from(await makeRulePdfInOwnProcess(input))
      .toString()
      .slice("%PDF-".length, -"%%EOF".length)
      .split(",")
      // Node and macOS add these.
      .filter((name) => !/^(NODE_CHANNEL_|__CF)/.test(name));
    expect(names.sort()).toEqual([
      "MALLOC_ARENA_MAX",
      "MALLOC_MMAP_THRESHOLD_",
      "NODE_ENV",
    ]);
  });

  it("is nothing the hourly job could make by itself", async () => {
    const job = await buildAsInTheImage(
      "scripts/send-rule-follow-up.ts",
      "follow-up-mail.bundle.cjs",
      folder,
    );
    expect(await readFile(job, "utf8")).not.toMatch(
      /pdfkit|fontkit|require\("sharp"\)/,
    );
  });

  it("lets the app's pages go first", async () => {
    runs(RUNS_ON);
    const made = makeRulePdfInOwnProcess(input).catch(() => {});
    expect(os.getPriority(started[0]!.pid)).toBeGreaterThan(os.getPriority());
    started[0]!.kill("SIGKILL");
    await made;
  });
});

describe("a PDF process that fails", () => {
  it.each([
    [
      "breaks off",
      `process.once("message", ({ rule }) => {
        throw new TypeError("Cannot read " + JSON.stringify(rule));
      })`,
      [],
      /^The PDF process ended with 1 TypeError at .*:\d+:\d+\)?$/,
    ],
    [
      "runs out of memory",
      `const all = []; for (;;) all.push(new Array(1e5).fill(all.length));`,
      ["--max-old-space-size=20"],
      /^The PDF process ended with SIG[A-Z]+ heap out of memory/,
    ],
    [
      "is killed from outside",
      `process.kill(process.pid, "SIGKILL")`,
      [],
      /^The PDF process ended with SIGKILL$/,
    ],
    [
      "ends halfway through the file",
      `process.stdout.write("%PDF-1.3 half", () => process.exit())`,
      [],
      /^The PDF process gave no whole PDF$/,
    ],
  ])(
    "says why without the Rule when it %s",
    async (_name, code, flags, why) => {
      runs(code, ...flags);
      const err = await makeRulePdfInOwnProcess(input).catch((e) => e);
      expect(err).toBeInstanceOf(Error);
      expect(err.message).toMatch(why);
      expect(err.message).not.toContain(WORDS);
      expect(isGone(started[0]!)).toBe(true);
    },
    20_000,
  );

  it("fails when it cannot start", async () => {
    stand.command = path.join(folder, "missing");
    await expect(makeRulePdfInOwnProcess(input)).rejects.toThrow("ENOENT");
  });

  it("fails when there is neither the bundle nor the script", async () => {
    const empty = await mkdtemp(path.join(folder, "empty-"));
    vi.stubEnv("NODE_ENV", "production");
    vi.spyOn(process, "cwd").mockReturnValue(empty);
    await expect(makeRulePdfInOwnProcess(input)).rejects.toThrow(
      /^The PDF process ended with 1 Error/,
    );
  });

  it("is ended at the limit, and has ended when that is known", async () => {
    PDF_LIMITS.pdfMs = 300;
    runs(RUNS_ON);
    await expect(makeRulePdfInOwnProcess(input)).rejects.toThrow(
      "took too long",
    );
    expect(isGone(started[0]!)).toBe(true);
  });

  it("is ended when nobody waits for the PDF any more", async () => {
    runs(RUNS_ON);
    const browser = new AbortController();
    const made = makeRulePdfInOwnProcess(longInput(), browser.signal);
    browser.abort();
    await expect(made).rejects.toThrow("not needed any more");
    expect(isGone(started[0]!)).toBe(true);
  });

  // The end of the app, however it comes, closes the channel between the two.
  it.each([
    ["before it reads the Rule", 0],
    ["while it makes the PDF", 1_500],
  ])("ends itself when the app is gone %s", async (_name, ms) => {
    void makeRulePdfInOwnProcess(longInput()).catch(() => {});
    const ended = once(started[0]!, "exit");
    setTimeout(() => started[0]!.disconnect(), ms);
    expect(await ended).toEqual([1, null]);
  });
});
