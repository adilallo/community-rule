import { type ChildProcess, execFile, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdtemp, readFile, rm, symlink } from "node:fs/promises";
import net, { type AddressInfo, type Socket } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { PrismaClient } from "@prisma/client";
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
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";
const DAY_MS = 24 * 60 * 60 * 1000;
const BUNDLE = "follow-up-mail.bundle.cjs";

/** The command of the Dockerfile, so a test sees what the image runs. */
async function buildAsInTheImage(folder: string): Promise<void> {
  const dockerfile = await readFile("Dockerfile", "utf8");
  const [, command] =
    /^RUN (\S*esbuild scripts\/send-rule-follow-up\.ts(?:.*\\\n)*.*)$/m.exec(
      dockerfile,
    )!;
  expect(command).toContain(`--outfile=${BUNDLE}`);
  await promisify(execFile)("sh", [
    "-c",
    command!.replace(
      `--outfile=${BUNDLE}`,
      `--outfile="${path.join(folder, BUNDLE)}"`,
    ),
  ]);
}

/**
 * The hourly job as the server runs it: the bundle, a mail server and Postgres.
 * Empties the Rules that are being deleted, their PDFs and the leases, and
 * mails every print follow-up that is due to a server inside this test.
 * Skipped unless TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")("The hourly job on Postgres", () => {
  let prisma: PrismaClient;
  let folder: string;
  let run: string;
  let owner: string;
  let mailServer: net.Server;
  let sockets: Socket[];
  let jobs: ChildProcess[];
  let mails: { to: string; text: string }[];
  /** Set when the owner's print mail is to wait for an answer. */
  let holdPrintMail: boolean;
  let answerPrintMail: ((_line: string) => void) | null;

  const invited = () => `sam-${run}@example.org`;

  const empty = () =>
    onThrowawayDatabase(prisma, databaseUrl, async (tx) => {
      await tx.deletedRuleCopy.deleteMany();
      await tx.publishedRule.deleteMany({
        where: { deletingSince: { not: null } },
      });
      await tx.jobLease.deleteMany();
    });

  /** Never ends a connection by itself. */
  function talk(socket: Socket) {
    sockets.push(socket);
    const say = (line: string) => socket.write(`${line}\r\n`);
    let to = "";
    let body: string[] | null = null;
    let rest = "";
    socket.on("error", () => {});
    say("220 ready");
    socket.on("data", (chunk) => {
      const lines = (rest + chunk.toString("latin1")).split("\r\n");
      rest = lines.pop()!;
      for (const line of lines) {
        if (body) {
          if (line !== ".") {
            body.push(line);
            continue;
          }
          mails.push({ to, text: body.join("\n") });
          body = null;
          say("250 ok");
        } else if (line.startsWith("RCPT")) {
          to = /<(.*)>/.exec(line)![1]!;
          if (to === owner && holdPrintMail) answerPrintMail = say;
          else say("250 ok");
        } else if (line === "DATA") {
          body = [];
          say("354 go on");
        } else say("250 ok");
      }
    });
  }

  /** A deleted Rule somebody waits for, and one whose print mail is due. */
  async function twoRules({ document }: { document?: { sections: [] } }) {
    const since = new Date(Date.now() - 60_000);
    const waiting = await prisma.publishedRule.create({
      data: {
        title: `Fern Hall ${run}`,
        // Nothing a PDF can be made of.
        document: document ?? [],
        deletingSince: since,
        stakeholders: { create: { email: invited() } },
      },
    });
    await prisma.deletedRuleCopy.create({
      data: {
        ruleId: waiting.id,
        title: waiting.title,
        filename: "fern-hall.pdf",
        // A second failure is one to look at.
        pdfTries: document ? 0 : 1,
        pdfTryAt: document ? null : since,
        expiresAt: since,
      },
    });
    await prisma.publishedRule.create({
      data: {
        title: `Elm Street ${run}`,
        document: { sections: [] },
        createdAt: new Date(Date.now() - 3 * DAY_MS),
        user: { create: { email: owner } },
      },
    });
    return waiting.id;
  }

  function startJob() {
    const { port } = mailServer.address() as AddressInfo;
    const job = spawn(process.execPath, [path.join(folder, BUNDLE)], {
      // The scheduler does not start it in its own folder.
      cwd: tmpdir(),
      env: {
        NODE_ENV: "production",
        CLOUDRON_POSTGRESQL_URL: databaseUrl,
        CLOUDRON_MAIL_SMTP_SERVER: "127.0.0.1",
        CLOUDRON_MAIL_SMTP_PORT: String(port),
        SESSION_SECRET: "test-pepper-16chars",
        RULE_FOLLOW_UP_ENABLED: "true",
      },
    });
    jobs.push(job);
    const said = { text: "" };
    for (const stream of [job.stdout, job.stderr]) {
      stream.on("data", (chunk) => (said.text += chunk));
    }
    return { job, said, ended: once(job, "close") };
  }

  const reportIn = (text: string) => {
    const line = text
      .split("\n")
      .find((each) => each.includes("People wait for the PDF"));
    return line ? JSON.parse(line) : null;
  };
  const untilPrintMailHangs = () =>
    vi.waitFor(() => expect(answerPrintMail).not.toBeNull(), {
      timeout: 20_000,
      interval: 20,
    });

  beforeAll(async () => {
    prisma = new PrismaClient({ datasourceUrl: databaseUrl, log: [] });
    folder = await mkdtemp(path.join(tmpdir(), "hourly-job-"));
    await buildAsInTheImage(folder);
    for (const name of ["node_modules", "public"]) {
      await symlink(path.resolve(name), path.join(folder, name));
    }
  }, 60_000);

  beforeEach(async () => {
    await empty();
    run = randomUUID().slice(0, 8);
    owner = `owner-${run}@example.org`;
    sockets = [];
    jobs = [];
    mails = [];
    holdPrintMail = false;
    answerPrintMail = null;
    mailServer = net.createServer(talk);
    mailServer.listen(0, "127.0.0.1");
    await once(mailServer, "listening");
  });

  afterEach(async () => {
    for (const job of jobs) job.kill("SIGKILL");
    for (const socket of sockets) socket.destroy();
    mailServer.close();
    await empty();
    await prisma.publishedRule.deleteMany({
      where: { user: { email: owner } },
    });
    await prisma.user.deleteMany({ where: { email: owner } });
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await rm(folder, { recursive: true, force: true });
  });

  it("makes and mails the PDF, then the print mail, and ends well", async () => {
    const id = await twoRules({ document: { sections: [] } });
    const { said, ended } = startJob();
    const [code] = await ended;

    expect(code, said.text).toBe(0);
    const ours = mails.filter(({ to }) => to.includes(run));
    expect(ours.map(({ to }) => to)).toEqual([invited(), owner]);
    // "%PDF-" in base64.
    expect(ours[0]!.text).toContain("JVBERi");
    expect(await prisma.publishedRule.count({ where: { id } })).toBe(0);
    expect(reportIn(said.text)).toBeNull();
  }, 40_000);

  it.each([
    ["arrives", "250 ok"],
    ["fails", "554 not today"],
  ])(
    "has reported the PDFs before the print mail, and ends with 1 when that one %s",
    async (_name, answer) => {
      holdPrintMail = true;
      const id = await twoRules({});
      const { job, said, ended } = startJob();
      await untilPrintMailHangs();

      expect(job.exitCode).toBeNull();
      expect(reportIn(said.text)).toMatchObject({
        waitingRules: 1,
        waitingPeople: 1,
        kinds: { pdfFailing: { ruleIds: [id] } },
      });

      answerPrintMail!(answer);
      const [code] = await ended;
      expect(code, said.text).toBe(1);
    },
    40_000,
  );

  it("loses nothing of the report when it is stopped during the print mail", async () => {
    holdPrintMail = true;
    const id = await twoRules({});
    const { job, said, ended } = startJob();
    await untilPrintMailHangs();
    job.kill("SIGKILL");
    await ended;

    expect(reportIn(said.text)).toMatchObject({
      kinds: { pdfFailing: { ruleIds: [id] } },
    });
    expect(said.text).toContain('"scope": "deletedRuleCopies"');
    expect(said.text).not.toContain('"scope": "ruleFollowUp"');
  }, 40_000);
});
