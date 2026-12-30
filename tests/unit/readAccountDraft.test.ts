import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readAccountDraft } from "../../app/(app)/create/utils/readAccountDraft";
import { loadServerDraft } from "../../lib/create/api";

vi.mock("../../lib/create/api", () => ({ loadServerDraft: vi.fn() }));

describe("readAccountDraft", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "true");
    vi.mocked(loadServerDraft).mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it("gives the account's draft", async () => {
    const loaded = { ok: true as const, draft: { title: "Oak Court" } };
    vi.mocked(loadServerDraft).mockResolvedValue(loaded);
    await expect(readAccountDraft("user-1")).resolves.toEqual(loaded);
    expect(loadServerDraft).toHaveBeenCalledWith("user-1");
  });

  it("gives none for a draft without answers", async () => {
    vi.mocked(loadServerDraft).mockResolvedValue({
      ok: true,
      draft: { currentStep: "community-size" },
    });
    await expect(readAccountDraft()).resolves.toEqual({
      ok: true,
      draft: null,
    });
  });

  it("does not ask the server while saving to an account is off", async () => {
    vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "false");
    await expect(readAccountDraft()).resolves.toEqual({
      ok: true,
      draft: null,
    });
    expect(loadServerDraft).not.toHaveBeenCalled();
  });

  it("gives up on a slow server without calling it empty", async () => {
    vi.useFakeTimers();
    vi.mocked(loadServerDraft).mockReturnValue(new Promise(() => {}));
    const read = readAccountDraft();
    await vi.advanceTimersByTimeAsync(3_000);
    await expect(read).resolves.toEqual({ ok: false });
  });
});
