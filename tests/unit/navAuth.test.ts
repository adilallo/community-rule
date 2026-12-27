import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getNavAuthSignedIn,
  NAV_AUTH_LIMIT_MS,
} from "../../lib/server/navAuth";

const getSessionUser = vi.hoisted(() => vi.fn());
const cookie = vi.hoisted(() => vi.fn());
const findSession = vi.hoisted(() => vi.fn());

vi.mock("next/cache", () => ({ unstable_noStore: () => {} }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: cookie }) }));
vi.mock("../../lib/server/db", () => ({
  prisma: { session: { findUnique: findSession } },
}));
vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => true,
  getSessionPepper: () => "a pepper for this test",
}));
vi.mock("../../lib/server/session", () => ({ getSessionUser }));

describe("getNavAuthSignedIn", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    getSessionUser.mockReset();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("answers from the session and leaves no timer behind", async () => {
    getSessionUser.mockResolvedValueOnce({ id: "u1" });
    await expect(getNavAuthSignedIn()).resolves.toBe(true);
    getSessionUser.mockResolvedValueOnce(null);
    await expect(getNavAuthSignedIn()).resolves.toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("counts a failed lookup as signed out", async () => {
    getSessionUser.mockRejectedValueOnce(new Error("no database"));
    await expect(getNavAuthSignedIn()).resolves.toBe(false);
  });

  it("stops waiting for a lookup that never answers", async () => {
    getSessionUser.mockReturnValueOnce(new Promise(() => {}));
    const answer = vi.fn();
    void getNavAuthSignedIn().then(answer);

    await vi.advanceTimersByTimeAsync(NAV_AUTH_LIMIT_MS - 1);
    expect(answer).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(answer).toHaveBeenCalledWith(false);
  });

  it("takes a failure after the limit without an unhandled rejection", async () => {
    let fail = (_error: Error) => {};
    getSessionUser.mockReturnValueOnce(
      new Promise((_resolve, reject) => (fail = reject)),
    );
    const answer = getNavAuthSignedIn();
    await vi.advanceTimersByTimeAsync(NAV_AUTH_LIMIT_MS);
    await expect(answer).resolves.toBe(false);
    fail(new Error("connection lost"));
    await vi.advanceTimersByTimeAsync(0);
  });

  it("asks the database only for a visitor who has a session cookie", async () => {
    const real = await vi.importActual<
      typeof import("../../lib/server/session")
    >("../../lib/server/session");
    getSessionUser.mockImplementation(real.getSessionUser);
    findSession.mockResolvedValue(null);

    cookie.mockReturnValue(undefined);
    await expect(getNavAuthSignedIn()).resolves.toBe(false);
    expect(findSession).not.toHaveBeenCalled();

    cookie.mockReturnValue({ value: "a token" });
    await expect(getNavAuthSignedIn()).resolves.toBe(false);
    expect(findSession).toHaveBeenCalledTimes(1);
  });
});
