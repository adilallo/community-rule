import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import {
  CreateFlowProvider,
  useCreateFlow,
} from "../../app/(app)/create/context/CreateFlowContext";
import { SignedInDraftHydration } from "../../app/(app)/create/SignedInDraftHydration";
import { CreateFlowTextFieldScreen } from "../../app/(app)/create/screens/text/CreateFlowTextFieldScreen";
import { CommunitySizeSelectScreen } from "../../app/(app)/create/screens/select/CommunitySizeSelectScreen";
import type { CreateFlowState } from "../../app/(app)/create/types";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  resetAnonymousDraftWriteTracking,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import * as unreadDraft from "../../app/(app)/create/utils/unreadAccountDraft";
import { AuthModalProvider } from "../../app/contexts/AuthModalContext";
import { MessagesProvider } from "../../app/contexts/MessagesContext";
import { loadServerDraft } from "../../lib/create/api";
import messages from "../../messages/en/index";
import { testPathname, testRouter } from "../mocks/navigation";

vi.mock("../../lib/create/api", () => ({ loadServerDraft: vi.fn() }));

const copy = messages.create.draftHydration;
const sessionUser = { id: "user-1", email: "maya@example.org" };
const saved: CreateFlowState = {
  title: "Garden Club",
  communityLocation: "York",
  selectedCommunitySizeIds: ["two"],
  selectedCoreValueIds: ["ecology"],
  currentStep: "core-values",
};

function StateProbe() {
  const { state, clearState } = useCreateFlow();
  return (
    <>
      <button type="button" onClick={() => clearState()}>
        clear
      </button>
      <output data-testid="state">{JSON.stringify(state)}</output>
    </>
  );
}

const nameStep = (
  <CreateFlowTextFieldScreen
    messageNamespace="create.community.communityName"
    stateField="title"
    maxLength={48}
    required
  />
);

/** What each request to the account answers with, once told to. */
let answers: ((
  _draft: CreateFlowState | null | "failed" | "loggedOut",
) => Promise<void>)[];

function openStep(step = nameStep) {
  return render(
    <MessagesProvider messages={messages}>
      <AuthModalProvider>
        <CreateFlowProvider enableLocalDraftMirroring>
          <SignedInDraftHydration sessionUser={sessionUser} sessionResolved />
          <StateProbe />
          {step}
        </CreateFlowProvider>
      </AuthModalProvider>
    </MessagesProvider>,
  );
}

const shown = (): CreateFlowState =>
  JSON.parse(screen.getByTestId("state").textContent ?? "{}");
const stored = (): CreateFlowState =>
  JSON.parse(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}");
const nameBox = () => screen.getByRole("textbox", { name: "Community name" });
const typeName = (value: string) =>
  fireEvent.change(nameBox(), { target: { value } });

describe("SignedInDraftHydration", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "true");
    testPathname.mockReturnValue("/create/community-name");
    testRouter.replace.mockReset();
    answers = [];
    vi.mocked(loadServerDraft)
      .mockReset()
      .mockImplementation(
        () =>
          new Promise((resolve) => {
            answers.push((draft) =>
              act(async () =>
                resolve(
                  draft === "failed"
                    ? { ok: false }
                    : draft === "loggedOut"
                      ? { ok: false, loggedOut: true }
                      : { ok: true, draft },
                ),
              ),
            );
          }),
      );
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    resetAnonymousDraftWriteTracking();
    testPathname.mockReset().mockReturnValue("/");
  });

  it("says nothing when the account has no draft", async () => {
    openStep();
    await answers[0](null);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(unreadDraft.isAccountDraftUnread(sessionUser.id)).toBe(false);
  });

  it("loads the draft and opens its step when nothing was answered here", async () => {
    openStep();
    await answers[0](saved);
    expect(shown()).toEqual(saved);
    expect(testRouter.replace).toHaveBeenCalledWith("/create/core-values");
    expect(unreadDraft.isAccountDraftUnread(sessionUser.id)).toBe(false);
  });

  it.each(["membership-methods", "decision-approaches", "conflict-management"])(
    "stays on %s, which Home links to, with the draft",
    async (step) => {
      testPathname.mockReturnValue(`/create/${step}`);
      openStep();
      await answers[0](saved);
      expect(shown()).toEqual(saved);
      expect(testRouter.replace).not.toHaveBeenCalled();
    },
  );

  it("opens the saved step from another step", async () => {
    testPathname.mockReturnValue("/create/communication-methods");
    openStep();
    await answers[0](saved);
    expect(testRouter.replace).toHaveBeenCalledWith("/create/core-values");
  });

  it("opens the edit of a finished Rule from a step Home links to", async () => {
    testPathname.mockReturnValue("/create/membership-methods");
    openStep();
    await answers[0]({
      ...saved,
      editingPublishedRuleId: "rule-1",
      currentStep: "edit-rule",
    });
    expect(testRouter.replace).toHaveBeenCalledWith("/create/edit-rule");
  });

  it("says the draft did not load, and loads it on Try again", async () => {
    openStep();
    await answers[0]("failed");
    expect(screen.getByRole("alert")).toHaveTextContent(copy.loadFailedTitle);
    fireEvent.click(screen.getByRole("button", { name: copy.loadFailedRetry }));
    await answers[1](saved);

    expect(shown()).toEqual(saved);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("asks for a login when it has ended, and keeps the answers given meanwhile", async () => {
    openStep();
    typeName("River");
    await answers[0]("loggedOut");

    expect(
      screen.getByRole("dialog", { name: messages.pages.login.title }),
    ).toBeInTheDocument();
    expect(stored().title).toBe("River");
    expect(unreadDraft.isAccountDraftUnread(sessionUser.id)).toBe(true);
  });

  it("asks for no login when the draft did not load for another reason", async () => {
    openStep();
    await answers[0]("failed");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("keeps a name typed while the draft was on its way, with the rest of the draft", async () => {
    openStep();
    typeName("River");
    await answers[0](saved);

    expect(nameBox()).toHaveValue("River");
    expect(shown()).toEqual({ ...saved, title: "River" });
    expect(stored()).toMatchObject({ ...saved, title: "River" });
    expect(testRouter.replace).not.toHaveBeenCalled();
    expect(unreadDraft.isAccountDraftUnread(sessionUser.id)).toBe(false);
  });

  it("keeps a size picked while the draft was on its way, with the rest of the draft", async () => {
    testPathname.mockReturnValue("/create/community-size");
    openStep(<CommunitySizeSelectScreen />);
    fireEvent.click(screen.getByRole("radio", { name: "1 member" }));
    const picked = shown().selectedCommunitySizeIds;
    expect(picked).toHaveLength(1);
    await answers[0](saved);

    expect(screen.getByRole("radio", { name: "1 member" })).toBeChecked();
    expect(screen.getAllByRole("radio", { checked: true })).toHaveLength(1);
    expect(shown()).toMatchObject({
      ...saved,
      selectedCommunitySizeIds: picked,
    });
    expect(testRouter.replace).not.toHaveBeenCalled();
  });

  it("counts the draft as read only once the page has it", async () => {
    const clear = unreadDraft.clearAccountDraftUnread;
    let shownWhenCleared: CreateFlowState = {};
    const spy = vi
      .spyOn(unreadDraft, "clearAccountDraftUnread")
      .mockImplementation(() => {
        shownWhenCleared = shown();
        clear();
      });
    openStep();
    typeName("River Club");
    await answers[0](saved);
    spy.mockRestore();
    expect(shownWhenCleared).toMatchObject({
      title: "River Club",
      communityLocation: "York",
    });
  });

  it("shows the saved name once a box emptied meanwhile is left", async () => {
    openStep();
    typeName("R");
    typeName("");
    await answers[0](saved);
    expect(nameBox()).toHaveValue("");
    fireEvent.blur(nameBox());
    expect(nameBox()).toHaveValue("Garden Club");
    expect(shown().title).toBe("Garden Club");
  });

  it("still loads the draft after a reload with only the new words stored", async () => {
    const page = openStep();
    typeName("River");
    page.unmount();
    openStep();
    expect(nameBox()).toHaveValue("River");
    expect(unreadDraft.isAccountDraftUnread(sessionUser.id)).toBe(true);
    await answers[1](saved);

    expect(shown()).toMatchObject({ ...saved, title: "River" });
    expect(testRouter.replace).not.toHaveBeenCalled();
  });

  it("keeps the new answers and loads the draft around them when Try again works", async () => {
    openStep();
    typeName("River");
    await answers[0]("failed");
    expect(shown().title).toBe("River");
    expect(unreadDraft.isAccountDraftUnread(sessionUser.id)).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: copy.loadFailedRetry }));
    await answers[1](saved);
    expect(shown()).toMatchObject({ ...saved, title: "River" });
  });

  it("does not bring back a draft that was saved or cleared while it was on its way", async () => {
    openStep();
    typeName("River");
    fireEvent.click(screen.getByRole("button", { name: "clear" }));
    await answers[0](saved);
    expect(shown()).toEqual({});
  });

  it.each([
    { what: "a draft of its own", draft: { title: "River" }, unread: false },
    {
      what: "changes to a finished Rule",
      draft: { title: "River", editingPublishedRuleId: "rule-1" },
      unread: true,
    },
  ])("asks for nothing when this browser holds $what", ({ draft, unread }) => {
    localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(draft));
    if (unread) {
      localStorage.setItem("create-flow-account-draft-unread", sessionUser.id);
    }
    openStep();
    expect(shown()).toMatchObject(draft);
    expect(loadServerDraft).not.toHaveBeenCalled();
  });
});
