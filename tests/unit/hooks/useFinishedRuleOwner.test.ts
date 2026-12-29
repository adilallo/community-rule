import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useFinishedRuleOwner } from "../../../app/(app)/create/hooks/useFinishedRuleOwner";
import {
  readLastPublishedRule,
  writeLastPublishedRule,
  type StoredLastPublishedRule,
} from "../../../lib/create/lastPublishedRule";

const { fetchDetail } = vi.hoisted(() => ({ fetchDetail: vi.fn() }));
vi.mock("../../../lib/create/api", () => ({
  fetchPublishedRuleDetail: fetchDetail,
}));

const FINISHED: StoredLastPublishedRule = {
  id: "rule-1",
  title: "Juniper Street",
  document: { sections: [] },
  guestBanner: "claimHint",
};
const answer = (viewerIsOwner: boolean, ownerEmail: string | null) => ({
  rule: { ...FINISHED, ownerEmail },
  viewerIsOwner,
});

async function open(userId: string | undefined, isAsking = false) {
  const hook = renderHook(
    ({ asking }) => useFinishedRuleOwner(userId, asking),
    { initialProps: { asking: isAsking } },
  );
  await act(async () => {});
  return hook;
}

describe("useFinishedRuleOwner", () => {
  beforeEach(() => {
    fetchDetail.mockReset();
    sessionStorage.clear();
    writeLastPublishedRule(FINISHED);
  });

  it("learns after a reload that the Rule was added to the account", async () => {
    fetchDetail.mockResolvedValue(answer(true, "ana@example.org"));
    await open("ana");
    expect(fetchDetail).toHaveBeenCalledExactlyOnceWith("rule-1");
    expect(readLastPublishedRule()?.ownerEmail).toBe("ana@example.org");
    expect(readLastPublishedRule()?.guestBanner).toBeUndefined();
  });

  it.each([
    ["this browser still holds it", answer(true, null)],
    ["it is not this person's", answer(false, null)],
    ["the server gave no answer", null],
  ])("changes nothing for a Rule that was not added: %s", async (_, detail) => {
    fetchDetail.mockResolvedValue(detail);
    const before = readLastPublishedRule();
    await open("ana");
    expect(fetchDetail).toHaveBeenCalledOnce();
    expect(readLastPublishedRule()).toEqual(before);
  });

  it("waits for the answer to the question to add the Rules", async () => {
    fetchDetail.mockResolvedValue(answer(true, "ana@example.org"));
    const { rerender } = await open("ana", true);
    expect(fetchDetail).not.toHaveBeenCalled();
    rerender({ asking: false });
    await act(async () => {});
    expect(readLastPublishedRule()?.ownerEmail).toBe("ana@example.org");
  });

  it("asks nothing for a guest, or when the owner is known", async () => {
    await open(undefined);
    writeLastPublishedRule({ ...FINISHED, ownerEmail: "ana@example.org" });
    await open("ana");
    expect(fetchDetail).not.toHaveBeenCalled();
  });

  it("keeps what changed here while the answer was on its way", async () => {
    let reply: (_detail: unknown) => void = () => {};
    fetchDetail.mockReturnValue(new Promise((done) => (reply = done)));
    await open("ana");
    writeLastPublishedRule({ ...FINISHED, title: "Juniper Street West" });
    await act(async () => reply(answer(true, "ana@example.org")));
    expect(readLastPublishedRule()).toMatchObject({
      title: "Juniper Street West",
      ownerEmail: "ana@example.org",
    });

    writeLastPublishedRule(FINISHED);
    await open("ana");
    writeLastPublishedRule({ ...FINISHED, id: "rule-2" });
    await act(async () => reply(answer(true, "ana@example.org")));
    expect(readLastPublishedRule()?.ownerEmail).toBeUndefined();
  });
});
