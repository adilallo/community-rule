import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createFlowUploadFailureMessageKey,
  uploadCreateFlowFile,
  UploadToServerError,
} from "../../lib/create/uploadToServer";

vi.mock(
  "../../lib/create/createFlowUploadValidation",
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import("../../lib/create/createFlowUploadValidation")
    >()),
    validateCreateFlowUploadFile: vi.fn(async () => ({ ok: true })),
  }),
);

const ANSWER = {
  url: "/api/uploads/oak",
  id: "oak",
  mimeType: "image/png",
  byteLength: 3,
};

class FakeRequest {
  static last: FakeRequest;
  upload: { onprogress?: (_event: Partial<ProgressEvent>) => void } = {};
  onload = () => {};
  onerror = () => {};
  onabort = () => {};
  status = 0;
  responseText = "";
  open = vi.fn();
  setRequestHeader = vi.fn();
  send = vi.fn();
  abort = vi.fn(() => this.onabort());
  constructor() {
    FakeRequest.last = this;
  }
  progress(loaded: number) {
    this.upload.onprogress?.({ lengthComputable: true, loaded, total: 100 });
  }
  answer(status: number, body: unknown) {
    this.status = status;
    this.responseText = JSON.stringify(body);
    this.onload();
  }
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("XMLHttpRequest", FakeRequest);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function send(userId?: string) {
  const onProgress = vi.fn();
  const controller = new AbortController();
  const outcome = uploadCreateFlowFile(
    new File(["oak"], "oak.png", { type: "image/png" }),
    "communityAvatar",
    userId,
    { onProgress, signal: controller.signal },
  ).then(
    (result) => result,
    (error: unknown) => error,
  );
  await vi.advanceTimersByTimeAsync(0);
  return { outcome, onProgress, controller, request: FakeRequest.last };
}

describe("a watched upload", () => {
  it("reports how much has gone out, and answers like the other one", async () => {
    const { outcome, onProgress, request } = await send();
    expect(request.open).toHaveBeenCalledWith("POST", "/api/uploads");
    request.progress(25);
    request.progress(100);
    expect(onProgress.mock.calls).toEqual([[0.25], [1]]);
    request.answer(200, ANSWER);
    await expect(outcome).resolves.toEqual(ANSWER);
  });

  it("goes on for as long as something moves, and fails after half a minute without", async () => {
    const { outcome, request } = await send();
    for (let step = 1; step <= 5; step += 1) {
      vi.advanceTimersByTime(29_000);
      request.progress(step);
    }
    expect(request.abort).not.toHaveBeenCalled();
    vi.advanceTimersByTime(30_000);
    expect(request.abort).toHaveBeenCalledTimes(1);
    await expect(outcome).resolves.toBeInstanceOf(Error);
  });

  it("names the account the page shows, or none", async () => {
    const named = await send("user-1");
    expect(named.request.setRequestHeader.mock.calls).toEqual([
      ["X-Shown-Account", "user-1"],
    ]);
    named.request.answer(200, ANSWER);
    await named.outcome;
    const guest = await send();
    expect(guest.request.setRequestHeader).not.toHaveBeenCalled();
    guest.request.answer(200, ANSWER);
    await guest.outcome;
  });

  it("asks for a login when another account is logged in", async () => {
    const { outcome, request } = await send("user-1");
    request.answer(409, { error: { code: "other_account", message: "No." } });
    expect(createFlowUploadFailureMessageKey(await outcome)).toBe(
      "errors.unauthorized",
    );
  });

  it("stops when it is told to", async () => {
    const { outcome, controller, request } = await send();
    controller.abort();
    expect(request.abort).toHaveBeenCalledTimes(1);
    await expect(outcome).resolves.toBeInstanceOf(Error);
  });

  it("passes on why the server refused it", async () => {
    const { outcome, request } = await send();
    request.answer(413, {});
    await expect(outcome).resolves.toMatchObject({
      status: 413,
      code: "FILE_TOO_LARGE",
    } satisfies Partial<UploadToServerError>);
  });

  it("tells a full account by the reason, not by the status", async () => {
    const refusal = async (details?: { reason: string }) => {
      const { outcome, request } = await send();
      const error = { code: "conflict", message: "No." };
      request.answer(409, { error, ...(details ? { details } : {}) });
      return createFlowUploadFailureMessageKey(await outcome);
    };
    expect(await refusal({ reason: "noRoom" })).toBe("errors.noRoom");
    expect(await refusal({ reason: "somethingElse" })).toBe("errors.generic");
    expect(await refusal()).toBe("errors.generic");
  });
});

describe("an upload nobody watches", () => {
  it("names the account the page shows, or none", async () => {
    const fetchMock = vi.fn(async (_url: string, _init: RequestInit) =>
      Response.json(ANSWER),
    );
    vi.stubGlobal("fetch", fetchMock);
    const file = new File(["oak"], "oak.png", { type: "image/png" });
    await uploadCreateFlowFile(file, "communityAvatar", "user-1");
    await uploadCreateFlowFile(file, "communityAvatar");
    expect(
      fetchMock.mock.calls.map(([, init]) =>
        new Headers(init.headers).get("X-Shown-Account"),
      ),
    ).toEqual(["user-1", null]);
  });
});
