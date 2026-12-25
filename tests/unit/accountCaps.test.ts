import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const ruleCountMock = vi.fn();
const inviteCountMock = vi.fn();
vi.mock("../../lib/server/db", () => ({
  prisma: {
    publishedRule: { count: (...args: unknown[]) => ruleCountMock(...args) },
    ruleStakeholder: {
      count: (...args: unknown[]) => inviteCountMock(...args),
    },
  },
}));

import {
  ACCOUNT_NEW_RULES_PER_DAY,
  ACCOUNT_RULE_CAP_MESSAGE,
  RULE_READER_CAP_MESSAGE,
  accountMayStartRule,
  capReached,
  consumeAccountInvites,
  consumeAccountNewRule,
  readerCapReached,
} from "../../lib/server/accountCaps";
import { MAX_STAKEHOLDER_EMAILS } from "../../lib/create/stakeholderLimits";

describe("account caps", () => {
  it("caps a Rule at 300 readers with the organizer message", () => {
    expect(MAX_STAKEHOLDER_EMAILS).toBe(300);
    const res = readerCapReached();
    expect(res.status).toBe(400);
  });

  it("points daily Rule caps at Ask an organizer", async () => {
    expect(ACCOUNT_NEW_RULES_PER_DAY).toBe(20);
    const res = capReached(ACCOUNT_RULE_CAP_MESSAGE);
    expect(res.status).toBe(429);
    const body = (await res.json()) as { error: { message: string } };
    expect(body.error.message).toContain("Ask an organizer");
  });

  it("uses the decided 300-reader copy", async () => {
    const res = readerCapReached();
    const body = (await res.json()) as { error: { message: string } };
    expect(body.error.message).toBe(RULE_READER_CAP_MESSAGE);
    expect(body.error.message).toContain("300 people");
  });
});

describe("daily account limits", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date("2026-12-23T09:00:00Z") });
    ruleCountMock.mockResolvedValue(0);
    inviteCountMock.mockResolvedValue(0);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("starts 20 Rules in a day, refuses the 21st, and allows one the next day", async () => {
    for (let i = 0; i < 20; i += 1) {
      expect(await consumeAccountNewRule("rules-a")).toBe(true);
    }
    // The stored count stays 0, as after deleting them all.
    expect(await accountMayStartRule("rules-a")).toBe(false);
    expect(await consumeAccountNewRule("rules-a")).toBe(false);
    expect(await consumeAccountNewRule("rules-b")).toBe(true);
    vi.advanceTimersByTime(24 * 60 * 60 * 1000 + 1);
    expect(await consumeAccountNewRule("rules-a")).toBe(true);
  });

  it("refuses the 21st Rule from the stored Rules alone, as after a restart", async () => {
    ruleCountMock.mockResolvedValue(19);
    expect(await consumeAccountNewRule("rules-c")).toBe(true);
    ruleCountMock.mockResolvedValue(20);
    expect(await accountMayStartRule("rules-c")).toBe(false);
    expect(await consumeAccountNewRule("rules-c")).toBe(false);
  });

  it("sends 300 invitations and resends in a day and refuses the 301st", async () => {
    expect(await consumeAccountInvites("invites-a", 299)).toBe(true);
    expect(await consumeAccountInvites("invites-a", 2)).toBe(false);
    // One resend: the stored count does not grow, the day's allowance does.
    expect(await consumeAccountInvites("invites-a", 1)).toBe(true);
    expect(await consumeAccountInvites("invites-a", 1)).toBe(false);
  });

  it("counts the invitations already stored today", async () => {
    inviteCountMock.mockResolvedValue(299);
    expect(await consumeAccountInvites("invites-b", 2)).toBe(false);
    expect(await consumeAccountInvites("invites-b", 1)).toBe(true);
  });
});

describe("publishRuleBodySchema community name", () => {
  afterEach(() => {
    vi.resetModules();
  });

  it("refuses a community name over 48 characters", async () => {
    const { publishRuleBodySchema } = await import(
      "../../lib/server/validation/createFlowSchemas"
    );
    const parsed = publishRuleBodySchema.safeParse({
      title: "A".repeat(49),
      document: {},
    });
    expect(parsed.success).toBe(false);
  });

  it("accepts a community name of 48 characters", async () => {
    const { publishRuleBodySchema } = await import(
      "../../lib/server/validation/createFlowSchemas"
    );
    const parsed = publishRuleBodySchema.safeParse({
      title: "A".repeat(48),
      document: {},
    });
    expect(parsed.success).toBe(true);
  });
});
