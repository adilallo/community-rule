import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useLogoUpload } from "../../../app/hooks";
import {
  uploadCreateFlowFile,
  UploadToServerError,
  type UploadWatch,
} from "../../../lib/create/uploadToServer";
import { validateCreateFlowUploadFile } from "../../../lib/create/createFlowUploadValidation";

vi.mock("../../../lib/create/uploadToServer", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("../../../lib/create/uploadToServer")
  >()),
  uploadCreateFlowFile: vi.fn(),
}));
vi.mock(
  "../../../lib/create/createFlowUploadValidation",
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import("../../../lib/create/createFlowUploadValidation")
    >()),
    validateCreateFlowUploadFile: vi.fn(async () => ({ ok: true })),
  }),
);

const oak = new File(["oak"], "oak.png", { type: "image/png" });
const elm = new File(["elm"], "elm.png", { type: "image/png" });

type Upload = {
  watch: UploadWatch;
  finish: (_url: string) => Promise<void>;
  fail: (_error?: Error) => Promise<void>;
};
let uploads: Upload[];

beforeEach(() => {
  vi.useFakeTimers();
  uploads = [];
  let previews = 0;
  URL.createObjectURL = vi.fn(() => `blob:${(previews += 1)}`);
  URL.revokeObjectURL = vi.fn();
  vi.mocked(uploadCreateFlowFile).mockImplementation(
    (_file, _purpose, _userId, watch) =>
      new Promise((resolve, reject) => {
        uploads.push({
          watch: watch!,
          finish: (url) => act(async () => resolve({ url } as never)),
          fail: (error = new Error("offline")) =>
            act(async () => reject(error)),
        });
      }),
  );
});

afterEach(() => vi.useRealTimers());

function open(readOwner?: () => string, userId?: string) {
  const onUploaded = vi.fn();
  const { result } = renderHook(() =>
    useLogoUpload({ onUploaded, readOwner, userId }),
  );
  return {
    onUploaded,
    hook: () => result.current,
    status: () => result.current.status,
    pick: (file: File) => act(async () => result.current.start(file)),
  };
}
const wait = (ms: number) => act(async () => vi.advanceTimersByTime(ms));

describe("useLogoUpload", () => {
  it("shows the picture at once, the ring after half a second and more words after ten", async () => {
    const { pick, status, hook } = open();
    await pick(oak);
    expect(status()).toMatchObject({
      kind: "sending",
      previewUrl: "blob:1",
      hasRing: false,
    });
    expect(hook().busy).toBe(true);
    await wait(499);
    expect(status()).toMatchObject({ hasRing: false });
    await wait(1);
    act(() => uploads[0].watch.onProgress(0.4));
    expect(status()).toMatchObject({
      hasRing: true,
      progress: 0.4,
      isSlow: false,
    });
    await wait(9_500);
    expect(status()).toMatchObject({ isSlow: true });
  });

  it("names the account the page shows, and nobody for a guest", async () => {
    await open(undefined, "u1").pick(oak);
    await open().pick(elm);
    expect(
      vi
        .mocked(uploadCreateFlowFile)
        .mock.calls.slice(-2)
        .map((call) => call[2]),
    ).toEqual(["u1", undefined]);
  });

  it("hands a finished logo over once and keeps its picture", async () => {
    const { pick, status, hook, onUploaded } = open();
    await pick(oak);
    const settled = hook().settled();
    await uploads[0].finish("/api/uploads/oak");
    expect(status()).toEqual({
      kind: "added",
      previewUrl: "blob:1",
      url: "/api/uploads/oak",
    });
    const logo = { url: "/api/uploads/oak", fileName: "oak.png" };
    expect(onUploaded.mock.calls).toEqual([[logo]]);
    await expect(settled).resolves.toEqual({ kind: "added", ...logo });
    await wait(20_000);
    expect(status().kind).toBe("added");
  });

  it("stops at Cancel and hands nothing over", async () => {
    const { pick, status, hook, onUploaded } = open();
    await pick(oak);
    const settled = hook().settled();
    act(() => hook().cancel());
    expect(uploads[0].watch.signal.aborted).toBe(true);
    expect(status()).toEqual({ kind: "idle" });
    await uploads[0].finish("/api/uploads/oak");
    expect(onUploaded).not.toHaveBeenCalled();
    expect(status()).toEqual({ kind: "idle" });
    await expect(settled).resolves.toEqual({ kind: "dropped" });
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:1");
  });

  it("lets a newer file win, and waits for that one", async () => {
    const { pick, status, hook, onUploaded } = open();
    await pick(oak);
    const settled = hook().settled();
    await pick(elm);
    await uploads[0].finish("/api/uploads/oak");
    expect(status()).toMatchObject({ kind: "sending", previewUrl: "blob:2" });
    await uploads[1].finish("/api/uploads/elm");
    expect(onUploaded.mock.calls).toEqual([
      [{ url: "/api/uploads/elm", fileName: "elm.png" }],
    ]);
    await expect(settled).resolves.toMatchObject({ url: "/api/uploads/elm" });
  });

  it("sends the same file again after a failure", async () => {
    const { pick, status, hook } = open();
    await pick(oak);
    const settled = hook().settled();
    await uploads[0].fail();
    expect(status()).toMatchObject({ kind: "failed", reason: "failed" });
    await expect(settled).resolves.toEqual({ kind: "failed" });
    await act(async () => hook().retry());
    expect(vi.mocked(uploadCreateFlowFile).mock.lastCall?.[0]).toBe(oak);
    await uploads[1].finish("/api/uploads/oak");
    expect(status().kind).toBe("added");
  });

  it("tells a file that is too large from one it cannot use", async () => {
    const { pick, status } = open();
    await pick(oak);
    await uploads[0].fail(new UploadToServerError(413, "FILE_TOO_LARGE"));
    expect(status()).toMatchObject({ reason: "tooLarge" });
    vi.mocked(validateCreateFlowUploadFile).mockResolvedValueOnce({
      ok: false,
      reason: "svg",
    });
    await pick(elm);
    expect(status()).toMatchObject({ reason: "invalidType" });
    expect(uploads).toHaveLength(1);
  });

  it("says when the account has no room, also for a logo sent elsewhere", async () => {
    const full = { kind: "failed", reason: "noRoom" };
    const { pick, status, hook } = open();
    await pick(oak);
    await uploads[0].fail(new UploadToServerError(409, "conflict", "noRoom"));
    expect(status()).toEqual(full);
    act(() => hook().cancel());
    act(() => hook().showNoRoom());
    expect(status()).toEqual(full);
    await pick(elm);
    act(() => hook().showNoRoom());
    expect(status()).toMatchObject({ kind: "sending" });
  });

  it.each(["finish", "fail"] as const)(
    "drops an upload whose owner has changed by the time it would %s",
    async (how) => {
      let owner = "one";
      const { pick, status, onUploaded } = open(() => owner);
      await pick(oak);
      owner = "two";
      await (how === "finish"
        ? uploads[0].finish("/api/uploads/oak")
        : uploads[0].fail());
      expect(onUploaded).not.toHaveBeenCalled();
      expect(status()).toEqual({ kind: "idle" });
    },
  );

  it("has nothing to wait for without an upload", async () => {
    await expect(open().hook().settled()).resolves.toEqual({ kind: "dropped" });
  });
});
