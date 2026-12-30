import { beforeEach, describe, expect, it, vi } from "vitest";
import { CreateFlowUploadValidationError } from "../../lib/create/createFlowUploadValidation";

const readPendingCommunityAvatarFile = vi.fn();
const clearPendingCommunityAvatarFile = vi.fn();
const uploadCreateFlowFile = vi.fn();

vi.mock("../../lib/create/pendingCommunityAvatarUpload", () => ({
  readPendingCommunityAvatarFile: (...args: unknown[]) =>
    readPendingCommunityAvatarFile(...args),
  clearPendingCommunityAvatarFile: (...args: unknown[]) =>
    clearPendingCommunityAvatarFile(...args),
}));

vi.mock("../../lib/create/uploadToServer", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/create/uploadToServer")>()),
  uploadCreateFlowFile: (...args: unknown[]) => uploadCreateFlowFile(...args),
}));

import {
  flushPendingCommunityAvatar,
  forgetFlushedCommunityAvatarUrl,
  forgetRemovedCommunityAvatar,
  stateWithPendingCommunityAvatar,
} from "../../lib/create/flushPendingCommunityAvatar";
import { UploadToServerError } from "../../lib/create/uploadToServer";
import { LOGO_DRAFT_KEY } from "../../lib/create/logoDraft";

const pending = new File([new Uint8Array([1, 2, 3])], "logo.png", {
  type: "image/png",
});

describe("flushPendingCommunityAvatar", () => {
  beforeEach(() => {
    readPendingCommunityAvatarFile.mockReset();
    clearPendingCommunityAvatarFile.mockReset();
    uploadCreateFlowFile.mockReset();
    clearPendingCommunityAvatarFile.mockResolvedValue(undefined);
    forgetFlushedCommunityAvatarUrl();
  });

  it("does nothing when no file is staged", async () => {
    readPendingCommunityAvatarFile.mockResolvedValue(null);
    await expect(flushPendingCommunityAvatar()).resolves.toEqual({
      status: "none",
    });
    expect(uploadCreateFlowFile).not.toHaveBeenCalled();
  });

  it("uploads once and remembers the url after the file is cleared", async () => {
    readPendingCommunityAvatarFile
      .mockResolvedValueOnce(pending)
      .mockResolvedValue(null);
    uploadCreateFlowFile.mockResolvedValue({ url: "/api/uploads/logo" });

    const [first, second] = await Promise.all([
      flushPendingCommunityAvatar(),
      flushPendingCommunityAvatar(),
    ]);

    expect(first).toEqual({ status: "uploaded", url: "/api/uploads/logo" });
    expect(second).toEqual(first);
    expect(uploadCreateFlowFile).toHaveBeenCalledTimes(1);
    expect(clearPendingCommunityAvatarFile).toHaveBeenCalledTimes(1);

    await expect(flushPendingCommunityAvatar()).resolves.toEqual({
      status: "uploaded",
      url: "/api/uploads/logo",
    });
    expect(uploadCreateFlowFile).toHaveBeenCalledTimes(1);
  });

  it("drops an invalid file and leaves a transient failure staged", async () => {
    readPendingCommunityAvatarFile.mockResolvedValue(pending);
    uploadCreateFlowFile.mockRejectedValueOnce(
      new CreateFlowUploadValidationError("tooLarge"),
    );

    await expect(flushPendingCommunityAvatar()).resolves.toEqual({
      status: "invalid",
    });
    expect(clearPendingCommunityAvatarFile).toHaveBeenCalledTimes(1);

    uploadCreateFlowFile.mockRejectedValueOnce(new Error("network"));
    await expect(flushPendingCommunityAvatar()).resolves.toEqual({
      status: "failed",
    });
    expect(clearPendingCommunityAvatarFile).toHaveBeenCalledTimes(1);
  });

  it("copies a successful upload onto publish state and blocks on failure", async () => {
    readPendingCommunityAvatarFile.mockResolvedValue(pending);
    uploadCreateFlowFile.mockResolvedValue({ url: "/api/uploads/logo" });

    await expect(
      stateWithPendingCommunityAvatar({ title: "Garden" }),
    ).resolves.toEqual({
      ok: true,
      state: { title: "Garden", communityAvatarUrl: "/api/uploads/logo" },
    });

    forgetFlushedCommunityAvatarUrl();
    uploadCreateFlowFile.mockRejectedValueOnce(new Error("network"));
    await expect(
      stateWithPendingCommunityAvatar({
        title: "Garden",
        communityAvatarFileName: "logo.png",
      }),
    ).resolves.toEqual({ ok: false, reason: "upload_failed" });
  });

  it("goes on without the logo when the account has no room, and keeps it", async () => {
    readPendingCommunityAvatarFile.mockResolvedValue(pending);
    uploadCreateFlowFile.mockRejectedValue(
      new UploadToServerError(409, "conflict", "noRoom"),
    );
    const state = { title: "Oak Street Garden" };
    await expect(stateWithPendingCommunityAvatar(state)).resolves.toEqual({
      ok: true,
      state,
      hasNoRoom: true,
    });
    expect(clearPendingCommunityAvatarFile).not.toHaveBeenCalled();
  });

  it("sends the logo for the account the page shows, and keeps it when that needs a login", async () => {
    readPendingCommunityAvatarFile.mockResolvedValue(pending);
    for (const error of [
      new UploadToServerError(409, "other_account"),
      new UploadToServerError(401, "unauthorized"),
    ]) {
      uploadCreateFlowFile.mockRejectedValueOnce(error);
      await expect(
        stateWithPendingCommunityAvatar({ title: "Garden" }, "user-1"),
      ).resolves.toEqual({ ok: false, reason: "logged_out" });
      expect(uploadCreateFlowFile).toHaveBeenLastCalledWith(
        pending,
        "communityAvatar",
        "user-1",
      );
    }
    expect(clearPendingCommunityAvatarFile).not.toHaveBeenCalled();
  });

  it("sends each upload for the account its page shows", async () => {
    readPendingCommunityAvatarFile.mockResolvedValue(pending);
    uploadCreateFlowFile.mockResolvedValue({ url: "/api/uploads/logo" });
    await Promise.all([
      flushPendingCommunityAvatar("user-1"),
      flushPendingCommunityAvatar("user-2"),
    ]);
    expect(uploadCreateFlowFile.mock.calls.map((call) => call[2])).toEqual([
      "user-1",
      "user-2",
    ]);
  });

  it("does not bring a removed logo back, whether it was sent or is on its way", async () => {
    readPendingCommunityAvatarFile.mockResolvedValueOnce(pending);
    uploadCreateFlowFile.mockResolvedValueOnce({ url: "/api/uploads/logo" });
    await flushPendingCommunityAvatar();
    readPendingCommunityAvatarFile.mockResolvedValue(null);
    forgetRemovedCommunityAvatar();
    await expect(flushPendingCommunityAvatar()).resolves.toEqual({
      status: "none",
    });

    let finish = () => {};
    readPendingCommunityAvatarFile.mockResolvedValueOnce(pending);
    uploadCreateFlowFile.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = () => resolve({ url: "/api/uploads/logo" });
      }),
    );
    const flush = flushPendingCommunityAvatar();
    await vi.waitFor(() =>
      expect(uploadCreateFlowFile).toHaveBeenCalledTimes(2),
    );
    forgetRemovedCommunityAvatar();
    finish();
    await expect(flush).resolves.toEqual({ status: "none" });
    await expect(flushPendingCommunityAvatar()).resolves.toEqual({
      status: "none",
    });
  });

  describe("when another draft takes over", () => {
    /** Another tab opens another Rule: only its write to storage reaches here. */
    const switchInOtherTab = () =>
      localStorage.setItem(LOGO_DRAFT_KEY, `other-tab-${Math.random()}`);
    const newLogo = new File([new Uint8Array([4])], "new.png", {
      type: "image/png",
    });
    const settleUploads = () => {
      const uploads: Array<{
        resolve: (_result: { url: string }) => void;
        reject: (_error: Error) => void;
      }> = [];
      uploadCreateFlowFile.mockImplementation(
        () =>
          new Promise((resolve, reject) => uploads.push({ resolve, reject })),
      );
      return uploads;
    };
    const uploadStarts = (count: number) =>
      vi.waitFor(() =>
        expect(uploadCreateFlowFile).toHaveBeenCalledTimes(count),
      );

    it.each([
      ["in this tab", forgetFlushedCommunityAvatarUrl],
      ["in another tab", switchInOtherTab],
    ])("does not hand out the uploaded logo, %s", async (_where, change) => {
      readPendingCommunityAvatarFile.mockResolvedValueOnce(pending);
      uploadCreateFlowFile.mockResolvedValue({ url: "/api/uploads/old" });
      await flushPendingCommunityAvatar();
      readPendingCommunityAvatarFile.mockResolvedValue(null);

      change();
      await expect(
        stateWithPendingCommunityAvatar({ title: "No logo" }),
      ).resolves.toEqual({ ok: true, state: { title: "No logo" } });
    });

    it("leaves a Rule its own logo", async () => {
      readPendingCommunityAvatarFile.mockResolvedValue(pending);
      uploadCreateFlowFile.mockResolvedValue({ url: "/api/uploads/old" });
      await flushPendingCommunityAvatar();
      forgetFlushedCommunityAvatarUrl();
      const state = { title: "Own", communityAvatarUrl: "/api/uploads/own" };
      await expect(stateWithPendingCommunityAvatar(state)).resolves.toEqual({
        ok: true,
        state,
      });
    });

    it.each([
      ["in this tab", forgetFlushedCommunityAvatarUrl],
      ["in another tab", switchInOtherTab],
    ])(
      "drops an upload that ends after the switch %s",
      async (_where, change) => {
        const uploads = settleUploads();
        readPendingCommunityAvatarFile.mockResolvedValueOnce(pending);
        const old = flushPendingCommunityAvatar();
        await uploadStarts(1);
        change();
        readPendingCommunityAvatarFile.mockResolvedValue(null);
        uploads[0].resolve({ url: "/api/uploads/old" });

        await expect(old).resolves.toEqual({ status: "none" });
        expect(clearPendingCommunityAvatarFile).not.toHaveBeenCalled();
        await expect(flushPendingCommunityAvatar()).resolves.toEqual({
          status: "none",
        });
      },
    );

    it.each([
      ["network", new Error("network")],
      ["refused file", new CreateFlowUploadValidationError("tooLarge")],
    ])(
      "says nothing of a %s failure after the switch",
      async (_what, error) => {
        const uploads = settleUploads();
        readPendingCommunityAvatarFile.mockResolvedValueOnce(pending);
        const old = flushPendingCommunityAvatar();
        await uploadStarts(1);
        forgetFlushedCommunityAvatarUrl();
        uploads[0].reject(error);
        await expect(old).resolves.toEqual({ status: "none" });
      },
    );

    it.each([true, false])(
      "uploads the new draft's logo by itself (old upload first: %s)",
      async (isOldFirst) => {
        const uploads = settleUploads();
        readPendingCommunityAvatarFile.mockResolvedValueOnce(pending);
        const old = flushPendingCommunityAvatar();
        await uploadStarts(1);
        forgetFlushedCommunityAvatarUrl();
        readPendingCommunityAvatarFile.mockResolvedValueOnce(newLogo);
        const next = flushPendingCommunityAvatar();
        await uploadStarts(2);
        expect(uploadCreateFlowFile).toHaveBeenLastCalledWith(
          newLogo,
          "communityAvatar",
          undefined,
        );

        const endOld = () => uploads[0].resolve({ url: "/api/uploads/old" });
        const endNew = () => uploads[1].resolve({ url: "/api/uploads/new" });
        if (isOldFirst) {
          endOld();
          await old;
          // Still one upload for the new draft, however often it is asked for.
          expect(flushPendingCommunityAvatar()).toBe(next);
          endNew();
        } else {
          endNew();
          await next;
          endOld();
        }

        await expect(old).resolves.toEqual({ status: "none" });
        await expect(next).resolves.toEqual({
          status: "uploaded",
          url: "/api/uploads/new",
        });
        readPendingCommunityAvatarFile.mockResolvedValue(null);
        await expect(flushPendingCommunityAvatar()).resolves.toEqual({
          status: "uploaded",
          url: "/api/uploads/new",
        });
        expect(clearPendingCommunityAvatarFile).toHaveBeenCalledTimes(1);
      },
    );
  });
});
