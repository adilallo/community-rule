import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const PEPPER = "test-pepper-16chars";
const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";

// Prisma's engine does not see variables stubbed inside a Vitest worker thread,
// so the address goes in through the constructor.
vi.mock("../../lib/server/db", async () => {
  const { PrismaClient } = await import("@prisma/client");
  return {
    prisma: new PrismaClient({
      datasourceUrl: process.env.TEST_DATABASE_URL?.trim() || undefined,
      log: [],
    }),
  };
});

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => true,
  getSessionPepper: () => PEPPER,
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => undefined, set: () => undefined }),
}));

import { prisma } from "../../lib/server/db";
import { hashSessionToken } from "../../lib/server/hash";
import { POST as OPEN_LOGIN_LINK } from "../../app/api/auth/magic-link/verify/route";
import { POST as OPEN_EMAIL_CHANGE_LINK } from "../../app/api/user/email-change/verify/route";

/**
 * Mocks cannot show that a failed save gives the link back, so these run
 * against Postgres. They add a trigger to a shared table: use a throwaway
 * database. Skipped unless TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")("Emailed links on Postgres", () => {
  const suffix = randomUUID().slice(0, 8);
  const email = `guest-${suffix}@example.org`;
  const newEmail = `new-${suffix}@example.org`;
  const userId = `user-${suffix}`;
  const fault = `test_fault_${suffix}`;
  const draft = { title: "QA Tenants Union", currentStep: "community-size" };

  async function failWrites(table: string, event: string, condition: string) {
    await prisma.$executeRawUnsafe(
      `CREATE FUNCTION ${fault}() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'injected failure'; END $$`,
    );
    await prisma.$executeRawUnsafe(
      `CREATE TRIGGER ${fault} BEFORE ${event} ON "${table}" FOR EACH ROW WHEN (${condition}) EXECUTE FUNCTION ${fault}()`,
    );
  }

  async function allowWrites() {
    await prisma.$executeRawUnsafe(`DROP FUNCTION IF EXISTS ${fault}() CASCADE`);
  }

  function post(handler: typeof OPEN_LOGIN_LINK, path: string, token: string) {
    const body = new FormData();
    body.set("token", token);
    return handler(
      new NextRequest(`https://x.test${path}`, { method: "POST", body }),
    );
  }

  const openLoginLink = async (token: string) =>
    (
      await post(OPEN_LOGIN_LINK, "/api/auth/magic-link/verify", token)
    ).headers.get("location");

  const openEmailChangeLink = async (token: string) =>
    (
      await post(OPEN_EMAIL_CHANGE_LINK, "/api/user/email-change/verify", token)
    ).headers.get("location");

  async function loginLink() {
    const token = `login-${randomUUID()}`;
    await prisma.magicLinkToken.create({
      data: {
        email,
        tokenHash: hashSessionToken(token, PEPPER),
        expiresAt: new Date(Date.now() + 60_000),
        nextPath: "/create/review?syncDraft=1",
        draftPayload: draft,
      },
    });
    return token;
  }

  async function emailChangeLink() {
    const token = `change-${randomUUID()}`;
    await prisma.emailChangeToken.create({
      data: {
        userId,
        newEmail,
        tokenHash: hashSessionToken(token, PEPPER),
        expiresAt: new Date(Date.now() + 60_000),
      },
    });
    return token;
  }

  beforeEach(async () => {
    await prisma.user.create({ data: { id: userId, email } });
  });

  afterEach(async () => {
    await allowWrites();
    await prisma.magicLinkToken.deleteMany({ where: { email } });
    await prisma.user.deleteMany({
      where: { email: { in: [email, newEmail] } },
    });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("moves a guest draft into the account once, on whichever request wins", async () => {
    const token = await loginLink();

    const destinations = await Promise.all([
      openLoginLink(token),
      openLoginLink(token),
    ]);

    expect(destinations.sort()).toEqual([
      "https://x.test/create/review?syncDraft=1",
      "https://x.test/login?error=invalid_link",
    ]);
    const drafts = await prisma.ruleDraft.findMany({ where: { userId } });
    expect(drafts.map((row) => row.payload)).toEqual([draft]);
  });

  it("keeps the login link when the guest draft cannot be saved", async () => {
    const token = await loginLink();
    await failWrites(
      "RuleDraft",
      "INSERT OR UPDATE",
      `NEW."userId" = '${userId}'`,
    );

    expect(await openLoginLink(token)).toBe("https://x.test/login?error=server");
    expect(await prisma.ruleDraft.count({ where: { userId } })).toBe(0);

    await allowWrites();
    expect(await openLoginLink(token)).toBe(
      "https://x.test/create/review?syncDraft=1",
    );
    expect(await prisma.ruleDraft.count({ where: { userId } })).toBe(1);
  });

  it("keeps the email-change link when the new address cannot be saved", async () => {
    const token = await emailChangeLink();
    await failWrites("User", "UPDATE", `NEW."id" = '${userId}'`);

    expect(await openEmailChangeLink(token)).toBe(
      "https://x.test/email-change/confirm?error=email_change_server",
    );

    await allowWrites();
    expect(await openEmailChangeLink(token)).toBe(
      "https://x.test/profile?email_change=ok",
    );
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect(user.email).toBe(newEmail);
  });

  it("spends an email-change link once when two requests race", async () => {
    const token = await emailChangeLink();

    const destinations = await Promise.all([
      openEmailChangeLink(token),
      openEmailChangeLink(token),
    ]);

    expect(destinations.sort()).toEqual([
      "https://x.test/email-change/confirm?error=email_change_expired",
      "https://x.test/profile?email_change=ok",
    ]);
  });
});
