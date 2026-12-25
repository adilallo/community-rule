import { beforeEach, describe, expect, it, vi } from "vitest";

const getSessionPepperMock = vi.fn();
const sendFollowUpMock = vi.fn();
const findManyMock = vi.fn();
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
  publishedRule: {
    findMany: (...args: unknown[]) => findManyMock(...args),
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

beforeEach(() => {
  getSessionPepperMock.mockReset();
  sendFollowUpMock.mockReset();
  findManyMock.mockReset();
  updateManyMock.mockReset();
  originFromHostMock.mockReset();
  getSessionPepperMock.mockReturnValue("test-pepper-16chars");
  originFromHostMock.mockReturnValue("https://staging.communityrule.info");
  sendFollowUpMock.mockResolvedValue(undefined);
  updateManyMock.mockResolvedValue({ count: 1 });
});

describe("sendDueRuleFollowUpEmails", () => {
  it("sends once to the pen-holder and records sentAt", async () => {
    findManyMock.mockResolvedValueOnce([dueRule()]);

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
    expect(updateManyMock).toHaveBeenCalledTimes(1);
    expect(updateManyMock).toHaveBeenCalledWith({
      where: { id: "rule-1", followUpEmailSentAt: null, updatedAt: lastSaved },
      data: { followUpEmailSentAt: now, updatedAt: lastSaved },
    });
    expect(findManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          followUpEmailSentAt: null,
          userId: { not: null },
          createdAt: { lte: new Date("2026-11-08T12:00:00.000Z") },
          uneditedCopy: false,
        },
      }),
    );
  });

  it("skips rows with no mailbox and does not mark them sent", async () => {
    findManyMock.mockResolvedValueOnce([dueRule({ user: { email: "" } })]);
    const result = await sendDueRuleFollowUpEmails(db as never);
    expect(result.skipped).toBe(1);
    expect(sendFollowUpMock).not.toHaveBeenCalled();
    expect(updateManyMock).not.toHaveBeenCalled();
  });

  it("does not send when another run already claimed the row", async () => {
    findManyMock.mockResolvedValueOnce([dueRule()]);
    updateManyMock.mockResolvedValueOnce({ count: 0 });
    const result = await sendDueRuleFollowUpEmails(db as never);
    expect(result).toEqual({ sent: 0, failed: 0, skipped: 1 });
    expect(sendFollowUpMock).not.toHaveBeenCalled();
  });

  it("clears the claim when mail fails so the hourly job can retry", async () => {
    findManyMock.mockResolvedValueOnce([dueRule({ id: "rule-3" })]);
    sendFollowUpMock.mockRejectedValueOnce(new Error("smtp down"));
    const now = new Date("2026-11-10T12:00:00.000Z");
    const result = await sendDueRuleFollowUpEmails(db as never, now);
    expect(result.failed).toBe(1);
    expect(sendFollowUpMock).toHaveBeenCalledTimes(1);
    expect(updateManyMock).toHaveBeenNthCalledWith(1, {
      where: { id: "rule-3", followUpEmailSentAt: null, updatedAt: lastSaved },
      data: { followUpEmailSentAt: now, updatedAt: lastSaved },
    });
    expect(updateManyMock).toHaveBeenNthCalledWith(2, {
      where: { id: "rule-3", followUpEmailSentAt: now, updatedAt: lastSaved },
      data: { followUpEmailSentAt: null, updatedAt: lastSaved },
    });
  });

  it("releases a claim on a Rule that was saved while its mail failed", async () => {
    findManyMock.mockResolvedValueOnce([dueRule()]);
    sendFollowUpMock.mockRejectedValueOnce(new Error("smtp down"));
    updateManyMock
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 0 });
    const now = new Date("2026-11-10T12:00:00.000Z");

    await sendDueRuleFollowUpEmails(db as never, now);

    expect(updateManyMock).toHaveBeenNthCalledWith(3, {
      where: { id: "rule-1", followUpEmailSentAt: now },
      data: { followUpEmailSentAt: null },
    });
  });

  it.each([
    [0, false],
    [1, true],
  ])("with %i people invited, invited is %s", async (stakeholders, invited) => {
    findManyMock.mockResolvedValueOnce([dueRule({ _count: { stakeholders } })]);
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
    findManyMock.mockResolvedValueOnce([dueRule({ visibility })]);
    await sendDueRuleFollowUpEmails(db as never);
    expect(sendFollowUpMock).toHaveBeenCalledWith(
      expect.objectContaining({ linkOn }),
    );
  });

  it.each([
    ["2026-11-11T09:00:00.000Z", false],
    ["2026-11-11T09:00:00.001Z", true],
  ])("run at %s, three days after finishing, late is %s", async (at, late) => {
    findManyMock.mockResolvedValueOnce([dueRule()]);
    await sendDueRuleFollowUpEmails(db as never, new Date(at));
    expect(sendFollowUpMock).toHaveBeenCalledWith(
      expect.objectContaining({ late }),
    );
  });
});
