import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  fetchAuthSession,
  loadPublishedRuleDetail,
} from "../../lib/create/api";
import { openRuleForEdit } from "../../lib/create/openRuleForEdit";

vi.mock("../../lib/create/api", () => ({
  fetchAuthSession: vi.fn(),
  loadPublishedRuleDetail: vi.fn(),
}));

const found = (viewerIsOwner: boolean, document: unknown = { sections: [] }) =>
  ({
    ok: true,
    detail: {
      viewerIsOwner,
      rule: {
        id: "rule-1",
        title: "Fern Street Garden",
        summary: null,
        document,
      },
    },
  }) as unknown as Awaited<ReturnType<typeof loadPublishedRuleDetail>>;
const refused = { ok: false, reason: "notFound" } as Awaited<
  ReturnType<typeof loadPublishedRuleDetail>
>;
const noAnswer = { ok: false, reason: "failed" } as Awaited<
  ReturnType<typeof loadPublishedRuleDetail>
>;
const ada = { user: { id: "u1", email: "ada@example.org" } } as Awaited<
  ReturnType<typeof fetchAuthSession>
>;

describe("openRuleForEdit", () => {
  beforeEach(() => {
    vi.mocked(loadPublishedRuleDetail).mockReset();
    vi.mocked(fetchAuthSession).mockReset().mockResolvedValue(ada);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("gives up on a server that does not answer in 30 seconds", async () => {
    vi.useFakeTimers();
    vi.mocked(loadPublishedRuleDetail).mockReturnValue(new Promise(() => {}));
    let outcome = "";
    void openRuleForEdit("rule-1").then((answer) => {
      outcome = answer.outcome;
    });
    await vi.advanceTimersByTimeAsync(29_900);
    expect(outcome).toBe("");
    await vi.advanceTimersByTimeAsync(200);
    expect(outcome).toBe("failed");
  });

  it("gives the owner the Rule", async () => {
    vi.mocked(loadPublishedRuleDetail).mockResolvedValue(found(true));
    expect(await openRuleForEdit("rule-1")).toMatchObject({
      outcome: "open",
      rule: { id: "rule-1", title: "Fern Street Garden" },
    });
    expect(fetchAuthSession).not.toHaveBeenCalled();
  });

  it.each([
    ["a deleted or private Rule", refused],
    ["someone else's public Rule", found(false)],
  ])("closes %s only after asking twice", async (_name, answer) => {
    vi.mocked(loadPublishedRuleDetail).mockResolvedValue(answer);
    expect((await openRuleForEdit("rule-1")).outcome).toBe("closed");
    expect(loadPublishedRuleDetail).toHaveBeenCalledTimes(2);
  });

  it("opens the Rule when the login arrived between the two requests", async () => {
    vi.mocked(loadPublishedRuleDetail)
      .mockResolvedValueOnce(refused)
      .mockResolvedValueOnce(found(true));
    expect((await openRuleForEdit("rule-1")).outcome).toBe("open");
  });

  it("asks someone logged out to log in", async () => {
    vi.mocked(loadPublishedRuleDetail).mockResolvedValue(refused);
    vi.mocked(fetchAuthSession).mockResolvedValue({ user: null } as never);
    expect(await openRuleForEdit("rule-1")).toEqual({ outcome: "loggedOut" });
  });

  it("never takes a fault for a deleted Rule", async () => {
    vi.mocked(loadPublishedRuleDetail).mockResolvedValue(noAnswer);
    expect(await openRuleForEdit("rule-1")).toEqual({ outcome: "failed" });

    vi.mocked(loadPublishedRuleDetail).mockResolvedValue(refused);
    vi.mocked(fetchAuthSession).mockResolvedValue({
      user: null,
      failed: true,
    } as never);
    expect(await openRuleForEdit("rule-1")).toEqual({ outcome: "failed" });

    vi.mocked(fetchAuthSession).mockResolvedValue(ada);
    vi.mocked(loadPublishedRuleDetail)
      .mockResolvedValueOnce(refused)
      .mockResolvedValueOnce(noAnswer);
    expect(await openRuleForEdit("rule-1")).toEqual({ outcome: "failed" });
  });

  it("does not open a Rule without its document", async () => {
    vi.mocked(loadPublishedRuleDetail).mockResolvedValue(found(true, null));
    expect(await openRuleForEdit("rule-1")).toEqual({ outcome: "failed" });
  });
});
