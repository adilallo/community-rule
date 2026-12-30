import { randomUUID } from "node:crypto";
import { Prisma, type PrismaClient } from "@prisma/client";
import { logger } from "../logger";
import { deletedRuleCopyUrl } from "../sharePaths";
import { originFromHost } from "../siteMetadata";
import {
  afterTries,
  claimCopy,
  newLinkEnd,
  settleFailed,
  settleSent,
} from "./deletedRuleClaims";
import { deletedRuleCopyToken } from "./deletedRuleCopyToken";
import { getSessionPepper } from "./env";
import { finishRuleDeletions } from "./finishRuleDeletions";
import { countInLease, endLease, holdLease } from "./jobLease";
import { checkDeletedRuleMailServer, sendDeletedRuleEmail } from "./mail";
import { mailFailure, type MailStep } from "./mailFailure";
import { PdfWaitError } from "./onePdfAtATime";
import { makeRuleCopy } from "./ruleCopyPdf";
import type { MakeRulePdf } from "./rulePdf";
import { makeRulePdfInOwnProcess } from "./rulePdfProcess";
import { utcTime } from "./utcTime";

const SCOPE = "deletedRuleCopies";
const LEASE = "deletedRuleCopies";
const MINUTE_MS = 60 * 1000;
/** One mail to a slow server can take almost ten minutes. */
const LEASE_MS = 15 * MINUTE_MS;
const RULES_AT_ONCE = 50;
const PEOPLE_AT_ONCE = 50;

/** Of the app and the hourly job together: login mails share the mail server. */
export const DELETED_RULE_MAILS_PER_HOUR = 200;

const LIMITS = {
  mailsPerHour: DELETED_RULE_MAILS_PER_HOUR,
  pdfs: 50,
  /** Nothing new starts after this. Cloudron ends a job after 30 minutes. */
  ms: 12 * MINUTE_MS,
  /** A PDF the mail server finds too large fails for everyone of its Rule. */
  failedMailsPerRule: 3,
  /** So many Rules in a row, and it is not about one Rule any more. */
  failedRules: 3,
};

export type SendLimits = typeof LIMITS;

export type DeletedRuleCopiesResult = {
  sent: number;
  /** Tries that ended without a yes from the mail server, for any reason. */
  failed: number;
  /** Refused for 30 days. They lose access without a mail. */
  gaveUp: number;
  gaveUpRuleIds: string[];
  pdfsMade: number;
  pdfsFailed: number;
  errors: number;
  /** Why the run ended before everything due was tried. */
  stopped:
    | null
    | "anotherRun"
    | "leaseLost"
    | "limit"
    | "mailDown"
    | "mailFailing";
};

function message(err: unknown): string {
  return err instanceof Error ? err.message : "failed";
}

type Run = {
  db: PrismaClient;
  origin: string;
  limits: SendLimits;
  ruleIds?: string[];
  makePdf: MakeRulePdf;
  /** Who holds the lease. */
  holder: string;
  startedAt: number;
  pepper: string;
  /** In a row, up to now. */
  failedRules: number;
  /** `null` when it has to be asked. PDFs are still made while it is down. */
  mailServer: null | "up" | "down";
  /** A mail did not get to the server, which was then asked once more. */
  askedAgain: boolean;
  result: DeletedRuleCopiesResult;
};

type CopyToMail = {
  id: string;
  ruleId: string;
  title: string;
  filename: string;
  pdf: Uint8Array;
};

/** Only one run goes on at a time, in the app or in the hourly job. */
async function runOnce(run: Run): Promise<void> {
  const { db, holder, result } = run;
  if (!(await hold(run))) {
    result.stopped = "anotherRun";
    return;
  }
  try {
    const setAside: string[] = [];
    // Those tried before last, or their next failure would hold up the rest.
    for (const repeats of [false, true]) {
      const seen = [...setAside];
      for (;;) {
        const ruleIds = await dueRules(run, repeats, seen);
        for (const ruleId of ruleIds) {
          if (result.stopped) return;
          seen.push(ruleId);
          if (await visit(run, ruleId, repeats)) setAside.push(ruleId);
        }
        if (ruleIds.length < RULES_AT_ONCE) break;
      }
    }
  } finally {
    await endLease(db, LEASE, holder);
  }
}

function hold({ db, holder }: Run) {
  return holdLease(db, { name: LEASE, holder, ms: LEASE_MS });
}

/** Before each mail and each PDF. */
async function mayGoOn(run: Run): Promise<boolean> {
  const { limits, result, startedAt } = run;
  if (result.stopped) return false;
  if (performance.now() - startedAt >= limits.ms) {
    result.stopped = "limit";
    return false;
  }
  const held = await hold(run);
  if (!held) result.stopped = "leaseLost";
  else if (held.doneThisHour >= limits.mailsPerHour) result.stopped = "limit";
  return !result.stopped;
}

/** Before each mail. A server that is down costs nobody a try. */
async function mayMail(run: Run): Promise<boolean> {
  if (run.mailServer === "down" || !(await mayGoOn(run))) return false;
  if (run.mailServer === "up") return true;
  try {
    await checkDeletedRuleMailServer();
  } catch (err) {
    const { code, responseCode } = err as {
      code?: string;
      responseCode?: number;
    };
    logger.warn({ scope: SCOPE, failure: "down", code, responseCode });
    run.mailServer = "down";
    return false;
  }
  run.mailServer = "up";
  if (run.askedAgain) {
    logger.warn({ scope: SCOPE, message: "The mail server answers again" });
  }
  // A slow server may have used up much of the lease.
  return mayGoOn(run);
}

/**
 * Rules with someone to mail, the longest waiting first. A Rule where somebody
 * was tried in vain comes after the others, and the one tried last comes last:
 * its PDF may be what the mail server does not take.
 */
async function dueRules(
  { db, ruleIds }: Run,
  repeats: boolean,
  seen: string[],
): Promise<string[]> {
  const now = utcTime(new Date());
  const tried = Prisma.sql`EXISTS (SELECT 1 FROM "RuleStakeholder" AS person
    WHERE person."ruleId" = rule."id" AND person."copyTries" > 0)`;
  const due = repeats
    ? Prisma.sql`(copy."pdf" IS NULL AND copy."pdfTryAt" <= ${now})
        OR (copy."pdf" IS NOT NULL AND EXISTS (
          SELECT 1 FROM "RuleStakeholder" AS person
          WHERE person."ruleId" = rule."id" AND person."copyTryAt" <= ${now}))`
    : Prisma.sql`(copy."pdf" IS NOT NULL OR copy."pdfTries" = 0) AND EXISTS (
        SELECT 1 FROM "RuleStakeholder" AS person
        WHERE person."ruleId" = rule."id" AND person."copyTries" = 0)`;
  const lastTry = Prisma.sql`GREATEST(copy."pdfTryAt", (
    SELECT max(person."copyTryAt") FROM "RuleStakeholder" AS person
    WHERE person."ruleId" = rule."id"))`;
  const rows = await db.$queryRaw<{ id: string }[]>`
    SELECT rule."id" FROM "PublishedRule" AS rule
    JOIN "DeletedRuleCopy" AS copy ON copy."ruleId" = rule."id"
    WHERE rule."deletingSince" IS NOT NULL AND (${due})
      AND rule."id" <> ALL(${seen})
      ${ruleIds ? Prisma.sql`AND rule."id" = ANY(${ruleIds})` : Prisma.empty}
    ORDER BY ${repeats ? lastTry : tried}, rule."deletingSince", rule."id"
    LIMIT ${RULES_AT_ONCE}`;
  return rows.map((row) => row.id);
}

/** True when the Rule is not to be tried again in this run. */
async function visit(
  run: Run,
  ruleId: string,
  repeats: boolean,
): Promise<boolean> {
  try {
    const copy = await copyToMail(run, ruleId);
    if (!copy) return true;
    const failedMails = await mailPeople(run, copy, repeats);
    await finishRuleDeletions(run.db, [ruleId]);
    if (failedMails === 0) return false;
    run.failedRules += 1;
    if (run.failedRules >= run.limits.failedRules) {
      run.result.stopped ??= "mailFailing";
    }
  } catch (err) {
    logger.error({ scope: SCOPE, ruleId, message: message(err) });
    run.result.errors += 1;
  }
  return true;
}

/** The stored PDF, made now when a deleted account left that open. */
async function copyToMail(
  run: Run,
  ruleId: string,
): Promise<CopyToMail | null> {
  const { db, origin, limits, result } = run;
  const stored = await db.deletedRuleCopy.findUnique({
    // Without mail, a PDF that is stored already has nothing to be read for.
    where: { ruleId, ...(run.mailServer === "down" ? { pdf: null } : {}) },
    select: {
      id: true,
      ruleId: true,
      title: true,
      filename: true,
      pdf: true,
      pdfTries: true,
      pdfTryAt: true,
    },
  });
  if (stored?.pdf) return { ...stored, pdf: stored.pdf };
  if (!stored || (stored.pdfTryAt && stored.pdfTryAt > new Date())) {
    return null;
  }
  if (result.pdfsMade + result.pdfsFailed >= limits.pdfs) return null;
  if (!(await mayGoOn(run))) return null;
  let started = false;
  // The wait for another PDF counts as time of this run, and not as a try.
  const mayStart = async () => {
    if (!(await mayGoOn(run))) return false;
    // Ahead of the try, so a Rule that ends the server is not tried at once.
    const { count } = await db.deletedRuleCopy.updateMany({
      where: { ruleId, pdf: null, pdfTries: stored.pdfTries },
      data: {
        pdfTries: { increment: 1 },
        pdfTryAt: afterTries(stored.pdfTries),
      },
    });
    started = count > 0;
    return started;
  };
  let pdf: Uint8Array<ArrayBuffer>;
  try {
    const made = await makeRuleCopy(db, ruleId, origin, run.makePdf, mayStart);
    if (!made) return null;
    pdf = made.pdf;
  } catch (err) {
    if (err instanceof PdfWaitError) {
      logger.warn({ scope: SCOPE, ruleId, message: err.message });
      // The others would wait as long. The next run makes them.
      limits.pdfs = 0;
      return null;
    }
    if (!started) throw err;
    result.pdfsFailed += 1;
    logger.error({ scope: SCOPE, ruleId, message: message(err) });
    return null;
  }
  await db.deletedRuleCopy.update({
    where: { ruleId },
    data: { pdf },
    // Without this the database sends the whole PDF back.
    select: { ruleId: true },
  });
  result.pdfsMade += 1;
  return { ...stored, pdf };
}

/** Gives how many mails in a row failed at the end. */
async function mailPeople(
  run: Run,
  copy: CopyToMail,
  repeats: boolean,
): Promise<number> {
  let failedMails = 0;
  let after = "";
  for (;;) {
    const people = await run.db.ruleStakeholder.findMany({
      where: {
        ruleId: copy.ruleId,
        id: { gt: after },
        ...(repeats
          ? { OR: [{ copyTryAt: null }, { copyTryAt: { lte: new Date() } }] }
          : { copyTries: 0 }),
      },
      select: { id: true },
      orderBy: { id: "asc" },
      take: PEOPLE_AT_ONCE,
    });
    for (const { id } of people) {
      after = id;
      if (!(await mayMail(run))) return failedMails;
      let outcome = await mail(run, copy, id);
      // One lost connection must not hold up everyone else for an hour. The
      // server has nothing of this mail, so it cannot arrive twice.
      if (outcome === "notHandedOver" && (await mayMail(run))) {
        outcome = await mail(run, copy, id);
      }
      if (outcome === "sent") {
        failedMails = 0;
        run.failedRules = 0;
      }
      if (outcome === "failed") failedMails += 1;
      if (failedMails >= run.limits.failedMailsPerRule) return failedMails;
    }
    if (people.length < PEOPLE_AT_ONCE) return failedMails;
  }
}

/** `other` says nothing about how the mails after it will do. */
async function mail(
  run: Run,
  copy: CopyToMail,
  id: string,
): Promise<"sent" | "failed" | "notHandedOver" | "other"> {
  const { db, origin, result } = run;
  const { ruleId } = copy;
  const claim = await claimCopy(db, { id, ruleId });
  if (!claim) return "other";
  await countInLease(db, LEASE, run.holder);
  const linkEndsAt = newLinkEnd();
  const endsAt = linkEndsAt.getTime();
  const reached: { step: MailStep | null } = { step: null };
  try {
    await sendDeletedRuleEmail({
      to: claim.to,
      origin,
      communityName: copy.title,
      pdfUrl: deletedRuleCopyUrl(
        origin,
        copy.id,
        endsAt,
        deletedRuleCopyToken(copy.id, endsAt, run.pepper),
      ),
      pdf: { filename: copy.filename, content: copy.pdf },
      onStep: (step) => {
        reached.step = step;
      },
    });
  } catch (err) {
    result.failed += 1;
    const failure = mailFailure(err, reached.step);
    logger.warn({
      scope: SCOPE,
      ruleId,
      failure,
      code: (err as { responseCode?: number } | null)?.responseCode,
    });
    if (failure === "down") {
      run.mailServer = run.askedAgain ? "down" : null;
      run.askedAgain = true;
    }
    const gaveUp = await settleFailed(db, claim, {
      failure,
      handedOver: reached.step === "handedOver",
      linkEndsAt,
    });
    if (gaveUp) {
      result.gaveUp += 1;
      if (!result.gaveUpRuleIds.includes(ruleId)) {
        result.gaveUpRuleIds.push(ruleId);
      }
    }
    if (failure === "down") return "notHandedOver";
    return failure === "unclear" || failure === "unanswered"
      ? "failed"
      : "other";
  }
  result.sent += 1;
  await settleSent(db, claim, linkEndsAt);
  return "sent";
}

/**
 * Makes the PDFs that are missing, mails them to everyone who waits, and ends
 * the access of each person whose mail the mail server took. What a run does
 * not get to, the next one does.
 */
export async function sendDeletedRuleCopies(
  db: PrismaClient,
  opts: {
    ruleIds?: string[];
    origin?: string;
    limits?: Partial<SendLimits>;
    makePdf?: MakeRulePdf;
  } = {},
): Promise<DeletedRuleCopiesResult> {
  const run: Run = {
    db,
    origin: opts.origin ?? originFromHost(null),
    limits: { ...LIMITS, ...opts.limits },
    ruleIds: opts.ruleIds,
    makePdf: opts.makePdf ?? makeRulePdfInOwnProcess,
    holder: randomUUID(),
    startedAt: performance.now(),
    pepper: getSessionPepper(),
    failedRules: 0,
    mailServer: null,
    askedAgain: false,
    result: {
      sent: 0,
      failed: 0,
      gaveUp: 0,
      gaveUpRuleIds: [],
      pdfsMade: 0,
      pdfsFailed: 0,
      errors: 0,
      stopped: null,
    },
  };
  await runOnce(run);
  if (run.mailServer === "down") run.result.stopped = "mailDown";
  return run.result;
}
