import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import {
  CreateFlowProvider,
  useCreateFlow,
} from "../../app/(app)/create/context/CreateFlowContext";
import { SignedInDraftHydration } from "../../app/(app)/create/SignedInDraftHydration";
import { useCreateFlowFinalize } from "../../app/(app)/create/hooks/useCreateFlowFinalize";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { resetAnonymousDraftWriteTracking } from "../../app/(app)/create/utils/anonymousDraftStorage";
import { answersVersion } from "../../lib/create/finishedAnswers";
import messages from "../../messages/en/index";
import { testPathname, testRouter } from "../mocks/navigation";
import { renderWithProviders } from "../utils/test-utils";
import { ruleIsUnchanged } from "../utils/ruleSaveCheck";

const sessionUser = { id: "user-1", email: "maya@example.org" };
const savedAt = "2026-01-01T00:00:00.000Z";
const saved: CreateFlowState = {
  title: "Garden Club",
  communityContext: "We tend a shared garden.",
  selectedCommunitySizeIds: ["two"],
};

function FinishStep() {
  const { state, updateState, clearState, markCreateFlowInteraction } =
    useCreateFlow();
  const { finalize } = useCreateFlowFinalize({
    checkBeforeSave: ruleIsUnchanged,
    state,
    router: testRouter,
    openLogin: vi.fn(),
    updateState,
    loginReturnPath: "/create/final-review",
    sessionUser,
    onPublished: clearState,
  });
  return (
    <>
      <input
        aria-label="Name"
        value={state.title ?? ""}
        onChange={(event) => {
          markCreateFlowInteraction();
          updateState({ title: event.target.value });
        }}
      />
      <button type="button" onClick={() => void finalize()}>
        Finish
      </button>
    </>
  );
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

/** Answers the reads of the account's draft, in order, once told to. */
let answerRead: ((_answer: "draft" | "failed") => Promise<void>)[];
let deletes: string[];
let published: { title: string; draft?: unknown }[];

function openStep() {
  renderWithProviders(
    <CreateFlowProvider enableLocalDraftMirroring>
      <SignedInDraftHydration sessionUser={sessionUser} sessionResolved />
      <FinishStep />
    </CreateFlowProvider>,
  );
}

const typeName = (value: string) =>
  fireEvent.change(screen.getByRole("textbox", { name: "Name" }), {
    target: { value },
  });

async function finish() {
  fireEvent.click(screen.getByRole("button", { name: "Finish" }));
  await waitFor(() => expect(testRouter.push).toHaveBeenCalled());
}

/** Finish names the account's save to the server, then deletes only that one. */
function expectClears(answers: CreateFlowState) {
  expect(published).toMatchObject([
    {
      title: answers.title,
      draft: { revision: savedAt, answers: answersVersion(answers) },
    },
  ]);
  expect(deletes).toEqual([
    `/api/drafts/me?revision=${encodeURIComponent(savedAt)}`,
  ]);
}

describe("Finish after the account's draft came late", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "true");
    testPathname.mockReturnValue("/create/final-review");
    testRouter.push.mockReset();
    answerRead = [];
    deletes = [];
    published = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url === "/api/rules") {
          published.push(JSON.parse(String(init?.body)));
          return json({ rule: { id: "rule-1", title: published[0].title } });
        }
        if (url.startsWith("/api/drafts/me") && init?.method === "DELETE") {
          deletes.push(url);
          return json({ ok: true });
        }
        if (url === "/api/drafts/me" && !init?.method) {
          return new Promise<Response>((resolve) => {
            answerRead.push((answer) =>
              act(async () =>
                resolve(
                  answer === "failed"
                    ? json({ error: { code: "internal_error" } }, 500)
                    : json({ draft: { payload: saved, updatedAt: savedAt } }),
                ),
              ),
            );
          });
        }
        throw new Error(`Unexpected request: ${init?.method} ${url}`);
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    resetAnonymousDraftWriteTracking();
    testPathname.mockReset().mockReturnValue("/");
  });

  it("clears the draft that loaded slowly", async () => {
    openStep();
    await answerRead[0]("draft");
    await finish();
    expectClears(saved);
  });

  it("clears the draft that answers given meanwhile were laid over", async () => {
    openStep();
    typeName("River Club");
    await answerRead[0]("draft");
    await finish();
    expectClears({ ...saved, title: "River Club" });
  });

  it("clears the draft that only loaded on Try again", async () => {
    openStep();
    typeName("River Club");
    await answerRead[0]("failed");
    fireEvent.click(
      screen.getByRole("button", {
        name: messages.create.draftHydration.loadFailedRetry,
      }),
    );
    await answerRead[1]("draft");
    await finish();
    expectClears({ ...saved, title: "River Club" });
  });

  it.each(["is still on its way", "could not be read"])(
    "names and deletes no draft that %s",
    async (reason) => {
      openStep();
      typeName("River Club");
      if (reason === "could not be read") await answerRead[0]("failed");
      await finish();
      expect(published).toHaveLength(1);
      expect(published[0]).not.toHaveProperty("draft");
      expect(deletes).toEqual([]);
    },
  );
});
