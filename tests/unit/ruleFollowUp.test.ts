import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getSessionPepperMock = vi.fn();
const sendFollowUpMock = vi.fn();
const findManyMock = vi.fn();
const findFirstMock = vi.fn();
const updateMock = vi.fn();
const updateManyMock = vi.fn();
const originFromHostMock = vi.fn();

vi.mock("../../lib/server/env", () => ({
  getSessionPepper: () => getSessionPepperMock(),
}));

vi.mock("../../lib/server/mail", () => ({
  sendRuleFollowUpEmail: (...args: unknown[]) => sendFollowUpMock(...args),
}));

vi.mock("../../lib/siteMetadata", () => ({
  originFromHost: () => originFromHostMock(),
}));

vi.mock("../../lib/logger", () => ({
  logger: { info: vi.fn(), error: vi.fn() },
}));

import { sendDueRuleFollowUpEmails } from "../../lib/server/ruleFollowUp";

const db = {
  $transaction: (work: (_tx: unknown) => Promise<unknown>) => work(db),
  $queryRaw: async () => [],
  publishedRule: {
    findMany: (...args: unknown[]) => findManyMock(...args),
    findFirst: (...args: unknown[]) => findFirstMock(...args),
    update: (...args: unknown[]) => updateMock(...args),
    updateMany: (...args: unknown[]) => updateManyMock(...args),
  },
};

const lastSaved = new Date("2026-11-08T09:30:00.123Z");

function dueRule(overrides: Record<string, unknown> = {}) {
  return {
    id: "rule-1",
    title: "Garden Norms",
    exportTokenVersion: 0,
    visibility: "private",
    createdAt: new Date("2026-11-08T09:00:00.000Z"),
    updatedAt: lastSaved,
    _count: { stakeholders: 0 },
    user: { email: "pen@example.com" },
    ...overrides,
  };
}

/** Listed as due, and still so when its turn comes. */
function isDue(overrides: Record<string, unknown> = {}) {
  const { id, updatedAt, ...rule } = dueRule(overrides);
  findManyMock.mockResolvedValueOnce([{ id, updatedAt }]);
  findFirstMock.mockResolvedValueOnce(rule);
}

beforeEach(() => {
  vi.stubEnv("RULE_FOLLOW_UP_ENABLED", "true");
  getSessionPepperMock.mockReset();
  sendFollowUpMock.mockReset();
  findManyMock.mockReset();
  findFirstMock.mockReset();
  updateMock.mockReset();
  updateManyMock.mockReset();
  originFromHostMock.mockReset();
  getSessionPepperMock.mockReturnValue("test-pepper-16chars");
  originFromHostMock.mockReturnValue("https://staging.communityrule.info");
  sendFollowUpMock.mockResolvedValue(undefined);
  updateManyMock.mockResolvedValue({ count: 1 });
});

afterEach(() => vi.unstubAllEnvs());

describe("sendDueRuleFollowUpEmails", () => {
  it.each([undefined, "", "false", "1", "TRUE", " true "])(
    "leaves a large backlog alone with RULE_FOLLOW_UP_ENABLED set to %j",
    async (value) => {
      vi.stubEnv("RULE_FOLLOW_UP_ENABLED", value);
      vi.stubEnv("RULE_FOLLOW_UP_FROM", "hello@example.org");
      const pausedDb = { ...db, $transaction: vi.fn() };
      findManyMock.mockImplementationOnce(async () =>
        Array.from({ length: 10_000 }, (_, i) => ({
          id: `rule-${i}`,
          updatedAt: lastSaved,
        })),
      );

      expect(await sendDueRuleFollowUpEmails(pausedDb as never)).toEqual({
        sent: 0,
        failed: 0,
        skipped: 0,
      });
      expect(getSessionPepperMock).not.toHaveBeenCalled();
      expect(originFromHostMock).not.toHaveBeenCalled();
      expect(findManyMock).not.toHaveBeenCalled();
      expect(pausedDb.$transaction).not.toHaveBeenCalled();
      expect(findFirstMock).not.toHaveBeenCalled();
      expect(updateMock).not.toHaveBeenCalled();
      expect(updateManyMock).not.toHaveBeenCalled();
      expect(sendFollowUpMock).not.toHaveBeenCalled();
    },
  );

  it("sends once to the pen-holder and records sentAt", async () => {
    isDue();

    const now = new Date("2026-11-10T12:00:00.000Z");
    const result = await sendDueRuleFollowUpEmails(db as never, now);

    expect(result).toEqual({ sent: 1, failed: 0, skipped: 0 });
    expect(sendFollowUpMock).toHaveBeenCalledTimes(1);
    expect(sendFollowUpMock).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "pen@example.com",
        communityName: "Garden Norms",
        origin: "https://staging.communityrule.info",
        pdfUrl: expect.stringContaining("/export/pdf?t="),
        markdownUrl: expect.stringContaining("/export/md?t="),
      }),
    );
    expect(updateMock).toHaveBeenCalledTimes(1);
    expect(updateMock).toHaveBeenCalledWith({
      where: { id: "rule-1" },
      data: { followUpEmailSentAt: now, updatedAt: lastSaved },
    });
    expect(updateManyMock).not.toHaveBeenCalled();
    const due = {
      followUpEmailSentAt: null,
      userId: { not: null },
      createdAt: { lte: new Date("2026-11-08T12:00:00.000Z") },
      uneditedCopy: false,
    };
    expect(findManyMock).toHaveBeenCalledWith(
      expect.objectContaining({ where: due }),
    );
    expect(findFirstMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { ...due, id: "rule-1", updatedAt: lastSaved },
      }),
    );
  });

  it("skips rows with no mailbox and does not mark them sent", async () => {
    isDue({ user: { email: "" } });
    const result = await sendDueRuleFollowUpEmails(db as never);
    expect(result.skipped).toBe(1);
    expect(sendFollowUpMock).not.toHaveBeenCalled();
    expect(updateMock).not.toHaveBeenCalled();
    expect(updateManyMock).not.toHaveBeenCalled();
  });

  it("does not send when another run already claimed the row", async () => {
    findManyMock.mockResolvedValueOnce([dueRule()]);
    findFirstMock.mockResolvedValueOnce(null);
    const result = await sendDueRuleFollowUpEmails(db as never);
    expect(result).toEqual({ sent: 0, failed: 0, skipped: 1 });
    expect(sendFollowUpMock).not.toHaveBeenCalled();
    expect(updateMock).not.toHaveBeenCalled();
  });

  it("goes on with the next owner when one Rule cannot be claimed", async () => {
    findManyMock.mockResolvedValueOnce([dueRule({ id: "rule-0" }), dueRule()]);
    findFirstMock
      .mockRejectedValueOnce(new Error("the transaction ran out of time"))
      .mockResolvedValueOnce(dueRule());
    const result = await sendDueRuleFollowUpEmails(db as never);
    expect(result).toEqual({ sent: 1, failed: 1, skipped: 0 });
    expect(sendFollowUpMock).toHaveBeenCalledTimes(1);
    expect(updateManyMock).not.toHaveBeenCalled();
  });

  it("clears the claim when mail fails so the hourly job can retry", async () => {
    isDue({ id: "rule-3" });
    sendFollowUpMock.mockRejectedValueOnce(new Error("smtp down"));
    const now = new Date("2026-11-10T12:00:00.000Z");
    const result = await sendDueRuleFollowUpEmails(db as never, now);
    expect(result.failed).toBe(1);
    expect(sendFollowUpMock).toHaveBeenCalledTimes(1);
    expect(updateMock).toHaveBeenCalledWith({
      where: { id: "rule-3" },
      data: { followUpEmailSentAt: now, updatedAt: lastSaved },
    });
    expect(updateManyMock).toHaveBeenNthCalledWith(1, {
      where: { id: "rule-3", followUpEmailSentAt: now, updatedAt: lastSaved },
      data: { followUpEmailSentAt: null, updatedAt: lastSaved },
    });
  });

  it("releases a claim on a Rule that was saved while its mail failed", async () => {
    isDue();
    sendFollowUpMock.mockRejectedValueOnce(new Error("smtp down"));
    updateManyMock.mockResolvedValueOnce({ count: 0 });
    const now = new Date("2026-11-10T12:00:00.000Z");

    await sendDueRuleFollowUpEmails(db as never, now);

    expect(updateManyMock).toHaveBeenNthCalledWith(2, {
      where: { id: "rule-1", followUpEmailSentAt: now },
      data: { followUpEmailSentAt: null },
    });
  });

  it.each([
    [0, false],
    [1, true],
  ])("with %i people invited, invited is %s", async (stakeholders, invited) => {
    isDue({ _count: { stakeholders } });
    await sendDueRuleFollowUpEmails(db as never);
    expect(sendFollowUpMock).toHaveBeenCalledWith(
      expect.objectContaining({ invited }),
    );
  });

  it.each([
    ["private", false],
    ["shared_by_link", true],
    ["public_and_featured", true],
  ])("with visibility %s, linkOn is %s", async (visibility, linkOn) => {
    isDue({ visibility });
    await sendDueRuleFollowUpEmails(db as never);
    expect(sendFollowUpMock).toHaveBeenCalledWith(
      expect.objectContaining({ linkOn }),
    );
  });

  it.each([
    ["2026-11-11T09:00:00.000Z", false],
    ["2026-11-11T09:00:00.001Z", true],
  ])("run at %s, three days after finishing, late is %s", async (at, late) => {
    isDue();
    await sendDueRuleFollowUpEmails(db as never, new Date(at));
    expect(sendFollowUpMock).toHaveBeenCalledWith(
      expect.objectContaining({ late }),
    );
  });
});
