import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useFileGone } from "../../../app/(app)/create/hooks/useFileGone";
import type { CreateFlowState } from "../../../app/(app)/create/types";
import { fetchAuthSession } from "../../../lib/create/api";
import { isFileGone } from "../../../lib/create/draftFromClosedRule";

let state: CreateFlowState = {};
const updateState = vi.fn();

vi.mock("../../../app/(app)/create/context/CreateFlowContext", () => ({
  useCreateFlow: () => ({ state, updateState }),
}));
vi.mock("../../../lib/create/api", () => ({ fetchAuthSession: vi.fn() }));
vi.mock("../../../lib/create/draftFromClosedRule", () => ({
  isFileGone: vi.fn(),
}));

const OLD = "/api/uploads/11111111-1111-4111-8111-111111111111";
const NEW = "/api/uploads/22222222-2222-4222-8222-222222222222";
const person = { user: { id: "user-1", email: "rosa@example.org" } };

async function ask(address: string | null | undefined) {
  const view = renderHook(({ path }) => useFileGone(path), {
    initialProps: { path: address },
  });
  await act(async () => {});
  return view;
}

describe("useFileGone", () => {
  beforeEach(() => {
    state = {};
    updateState.mockReset();
    vi.mocked(isFileGone).mockReset().mockResolvedValue(true);
    vi.mocked(fetchAuthSession).mockReset().mockResolvedValue({ user: null });
  });

  it.each([null, undefined, "", "blob:new", "/assets/marketing/avatar-1.png"])(
    "asks nothing about %s",
    async (address) => {
      const { result } = await ask(address);
      expect(result.current).toBe(false);
      expect(isFileGone).not.toHaveBeenCalled();
    },
  );

  it("says nothing about a file that is there", async () => {
    vi.mocked(isFileGone).mockResolvedValue(false);
    const { result } = await ask(OLD);
    expect(result.current).toBe(false);
    expect(fetchAuthSession).not.toHaveBeenCalled();
  });

  it.each<[string, CreateFlowState, object, boolean]>([
    ["a guest's own draft", {}, { user: null }, true],
    [
      "a draft of the account that is logged in",
      { serverDraftRevision: "2026-01-01T00:00:00.000Z" },
      person,
      true,
    ],
    [
      "an account's draft after the login ended",
      { serverDraftRevision: "2026-01-01T00:00:00.000Z" },
      { user: null },
      false,
    ],
    [
      "a finished Rule after the login ended",
      { editingPublishedRuleId: "rule-1" },
      { user: null },
      false,
    ],
    ["a login nobody could check", {}, { user: null, failed: true }, false],
  ])("for %s", async (_whose, draft, session, isGone) => {
    state = draft;
    vi.mocked(fetchAuthSession).mockResolvedValue(
      session as Awaited<ReturnType<typeof fetchAuthSession>>,
    );
    const { result } = await ask(OLD);
    expect(result.current).toBe(isGone);
    expect(updateState).not.toHaveBeenCalled();
  });

  it("forgets the old answer as soon as another file is in its place", async () => {
    const { result, rerender } = await ask(OLD);
    expect(result.current).toBe(true);
    vi.mocked(isFileGone).mockResolvedValue(false);
    rerender({ path: NEW });
    expect(result.current).toBe(false);
    await act(async () => {});
    expect(result.current).toBe(false);
  });

  it("asks once about one address", async () => {
    const { rerender } = await ask(OLD);
    rerender({ path: OLD });
    await act(async () => {});
    expect(isFileGone).toHaveBeenCalledTimes(1);
  });
});
