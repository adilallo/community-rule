import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useEffect } from "react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import { InformationalScreen } from "../../app/(app)/create/screens/informational/InformationalScreen";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  setTransferPendingFlag,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { useCommunityLogoUpload } from "../../app/(app)/create/context/CommunityLogoUploadContext";
import {
  deleteServerDraft,
  fetchAuthSession,
  loadServerDraft,
  saveDraftToServer,
} from "../../lib/create/api";
import {
  clearPendingCommunityAvatarFile,
  readPendingCommunityAvatarFile,
} from "../../lib/create/pendingCommunityAvatarUpload";
import { uploadCreateFlowFile } from "../../lib/create/uploadToServer";
import messages from "../../messages/en/index";
import {
  keepWordsOf,
  keepWordsSavedFor,
  ownersOfKeptWords,
} from "../utils/keptWords";
import {
  act,
  cleanup,
  renderWithProviders as render,
  screen,
  waitFor,
} from "../utils/test-utils";
import { draftStorage } from "../../lib/create/draftAccount";

const nav = vi.hoisted(() => ({
  router: {
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => nav.router,
  usePathname: () => "/create/informational",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("../../lib/create/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/create/api")>()),
  fetchAuthSession: vi.fn(),
  loadServerDraft: vi.fn(),
  deleteServerDraft: vi.fn(),
  saveDraftToServer: vi.fn(),
}));

vi.mock("../../lib/create/pendingCommunityAvatarUpload", () => ({
  clearPendingCommunityAvatarFile: vi.fn(async () => undefined),
  readPendingCommunityAvatarFile: vi.fn(async () => null),
}));

vi.mock("../../lib/create/uploadToServer", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/create/uploadToServer")>()),
  uploadCreateFlowFile: vi.fn(),
}));

const copy = messages.create.community.informational;
const { keep, createRule } = messages.draftQuestion;
const revision = "2026-12-01T00:00:00.000Z";
const draft: CreateFlowState = {
  title: "Oak Court",
  currentStep: "community-size",
};
const accountDraft: CreateFlowState = {
  title: "Riverside Food Shelf",
  currentStep: "core-values",
  serverDraftRevision: revision,
};

const stored = () =>
  JSON.parse(
    draftStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "null",
  ) as CreateFlowState | null;
const heading = (name: string) => screen.findByRole("heading", { name });
const button = (name: string) => screen.findByRole("button", { name });

function open(inBrowser?: CreateFlowState) {
  if (inBrowser) {
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify(inBrowser),
    );
  }
  render(
    <CreateFlowLayoutClient>
      <InformationalScreen />
    </CreateFlowLayoutClient>,
  );
}

const question = () => screen.findByRole("dialog", { name: createRule.title });

/** The page's own Start a new Rule has the same name as the dialog's. */
async function agree() {
  const dialog = await question();
  const buttons = await screen.findAllByRole("button", {
    name: createRule.proceed,
  });
  await userEvent.click(buttons.find((node) => dialog.contains(node))!);
}

const logIn = () =>
  vi.mocked(fetchAuthSession).mockResolvedValue({
    user: { id: "u1", email: "maya@example.org" },
  });

describe("the first step with a draft", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "true");
    window.localStorage.clear();
    window.sessionStorage.clear();
    nav.router.push.mockReset();
    nav.router.replace.mockReset();
    vi.mocked(fetchAuthSession).mockReset().mockResolvedValue({ user: null });
    vi.mocked(loadServerDraft)
      .mockReset()
      .mockResolvedValue({ ok: true, draft: null });
    vi.mocked(readPendingCommunityAvatarFile)
      .mockReset()
      .mockResolvedValue(null);
    vi.mocked(clearPendingCommunityAvatarFile).mockClear();
    vi.mocked(deleteServerDraft)
      .mockReset()
      .mockResolvedValue(undefined as never);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
    window.localStorage.clear();
  });

  it("shows a guest's draft and continues on the step it was left on", async () => {
    open(draft);
    expect(await heading("Oak Court")).toBeInTheDocument();
    expect(screen.getByText(copy.draftInBrowser)).toBeInTheDocument();
    expect(screen.getByText(copy.startNewLine)).toBeInTheDocument();
    expect(screen.queryByText(copy.kitLine)).not.toBeInTheDocument();
    expect(await button("Exit")).toBeInTheDocument();

    await userEvent.click(await button("Continue"));
    expect(nav.router.push).toHaveBeenCalledWith("/create/community-size");
    expect(stored()).toMatchObject(draft);
  });

  it("shows it before the session has answered", async () => {
    vi.mocked(fetchAuthSession).mockReturnValue(new Promise(() => {}));
    open(draft);
    expect(await heading("Oak Court")).toBeInTheDocument();
    await userEvent.click(await button("Continue"));
    expect(nav.router.push).toHaveBeenCalledWith("/create/community-size");
  });

  it("keeps the ordinary title for a draft without a name", async () => {
    open({ communityContext: "We grow food.", currentStep: "community-size" });
    expect(await screen.findByText(copy.draftInBrowser)).toBeInTheDocument();
    expect(await heading(copy.title)).toBeInTheDocument();
  });

  it("starts at the next step when there is no draft", async () => {
    open();
    expect(await heading(copy.title)).toBeInTheDocument();
    expect(screen.getByText(copy.kitLine)).toBeInTheDocument();
    await userEvent.click(await button("Continue"));
    expect(nav.router.push).toHaveBeenCalledWith("/create/community-name");
  });

  it("Keep my draft closes the question and changes nothing", async () => {
    open(draft);
    await userEvent.click(await button(copy.startNew));
    await question();
    await userEvent.click(await button(keep));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(await heading("Oak Court")).toBeInTheDocument();
    expect(stored()).toMatchObject(draft);
    expect(nav.router.push).not.toHaveBeenCalled();
  });

  it("deletes the draft only after the second Start a new Rule", async () => {
    open(draft);
    await userEvent.click(await button(copy.startNew));
    await question();
    expect(stored()).toMatchObject(draft);
    await agree();

    expect(await heading(copy.title)).toBeInTheDocument();
    expect(stored()).toBeNull();
    expect(screen.queryByText(copy.startNewLine)).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("main")).toHaveFocus());
    await userEvent.click(await button("Continue"));
    expect(nav.router.push).toHaveBeenCalledWith("/create/community-name");
  });

  it("shows the account's draft, says where it is and deletes that version", async () => {
    logIn();
    vi.mocked(loadServerDraft).mockResolvedValue({
      ok: true,
      draft: accountDraft,
    });
    open();
    expect(await heading("Riverside Food Shelf")).toBeInTheDocument();
    expect(screen.getByText(copy.draftInAccount)).toBeInTheDocument();
    expect(nav.router.replace).not.toHaveBeenCalled();

    await userEvent.click(await button(copy.startNew));
    await question();
    expect(deleteServerDraft).not.toHaveBeenCalled();
    await agree();
    await waitFor(() =>
      expect(deleteServerDraft).toHaveBeenCalledWith(revision, "u1"),
    );
    expect(await heading(copy.title)).toBeInTheDocument();
  });

  it("continues an account draft on its own step", async () => {
    logIn();
    vi.mocked(loadServerDraft).mockResolvedValue({
      ok: true,
      draft: accountDraft,
    });
    open();
    await heading("Riverside Food Shelf");
    await userEvent.click(await button("Continue"));
    expect(nav.router.push).toHaveBeenCalledWith("/create/core-values");
  });

  it("says the browser when the account cannot be read and a copy is here", async () => {
    logIn();
    vi.mocked(loadServerDraft).mockResolvedValue({ ok: false });
    open(draft);
    expect(await heading("Oak Court")).toBeInTheDocument();
    expect(screen.getByText(copy.draftInBrowser)).toBeInTheDocument();
    expect(await button("Continue")).toBeEnabled();
  });

  it("does not go on as if there were no draft when the account cannot be read", async () => {
    logIn();
    vi.mocked(loadServerDraft).mockResolvedValueOnce({ ok: false });
    open();
    const { loadFailedTitle, loadFailedRetry } = messages.create.draftHydration;
    expect(await screen.findByText(loadFailedTitle)).toBeInTheDocument();
    expect(await button("Continue")).toBeDisabled();

    vi.mocked(loadServerDraft).mockResolvedValue({
      ok: true,
      draft: accountDraft,
    });
    await userEvent.click(await button(loadFailedRetry));
    expect(await heading("Riverside Food Shelf")).toBeInTheDocument();
    expect(await button("Continue")).toBeEnabled();
    expect(screen.queryByText(loadFailedTitle)).not.toBeInTheDocument();
  });

  it("asks after a login has saved the draft, and deletes what it saved", async () => {
    logIn();
    setTransferPendingFlag("save-1");
    let finish: (_result: { ok: true; revision: string }) => void = () => {};
    vi.mocked(saveDraftToServer).mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    open(draft);
    await waitFor(() => expect(saveDraftToServer).toHaveBeenCalled());
    await userEvent.click(await button(copy.startNew));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    vi.mocked(loadServerDraft).mockResolvedValue({
      ok: true,
      draft: { ...draft, serverDraftRevision: revision },
    });
    finish({ ok: true, revision });
    await agree();

    expect(await heading(copy.title)).toBeInTheDocument();
    expect(deleteServerDraft).toHaveBeenCalledWith(revision, "u1");
    expect(stored()).toBeNull();
  });

  it("does not delete an account draft it could not read", async () => {
    logIn();
    open(draft);
    await heading("Oak Court");
    vi.mocked(loadServerDraft).mockResolvedValue({ ok: false });
    await userEvent.click(await button(copy.startNew));
    await agree();

    expect(
      await screen.findByText(messages.create.draftHydration.loadFailedTitle),
    ).toBeInTheDocument();
    expect(await button("Continue")).toBeDisabled();
    expect(deleteServerDraft).not.toHaveBeenCalled();
  });

  describe("the words kept on cards after Start a new Rule", () => {
    const edit: CreateFlowState = { ...draft, editingPublishedRuleId: "r1" };

    async function startNew(inBrowser?: CreateFlowState) {
      keepWordsOf("r1", "r2", undefined);
      keepWordsSavedFor("u2");
      open(inBrowser);
      await userEvent.click(await button(copy.startNew));
      await agree();
      expect(await heading(copy.title)).toBeInTheDocument();
    }

    it.each<[string, CreateFlowState, string[]]>([
      ["a new Rule's draft", draft, ["r1", "r2"]],
      ["changes to a finished Rule", edit, ["r2"]],
    ])("go with %s, and no other Rule's do", async (_what, ends, stay) => {
      await startNew(ends);
      expect(ownersOfKeptWords()).toEqual([...stay, "saved for u2"]);
    });

    it("go with the account's draft", async () => {
      logIn();
      vi.mocked(loadServerDraft).mockResolvedValue({
        ok: true,
        draft: accountDraft,
      });
      await startNew();
      expect(deleteServerDraft).toHaveBeenCalledWith(revision, "u1");
      expect(ownersOfKeptWords()).toEqual(["r1", "r2", "saved for u2"]);
    });

    it("stay for an account draft nobody could read", async () => {
      logIn();
      vi.mocked(loadServerDraft).mockResolvedValue({ ok: false });
      keepWordsOf("r1", "r2", undefined);
      open(edit);
      await userEvent.click(await button(copy.startNew));
      await agree();
      expect(
        await screen.findByText(messages.create.draftHydration.loadFailedTitle),
      ).toBeInTheDocument();
      expect(ownersOfKeptWords()).toEqual(["r2", "draft"]);
    });

    it("all stay after Keep my draft", async () => {
      keepWordsOf("r1", undefined);
      open(edit);
      await userEvent.click(await button(copy.startNew));
      await question();
      await userEvent.click(await button(keep));
      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
      expect(ownersOfKeptWords()).toEqual(["r1", "draft"]);
    });
  });

  describe("when something changes while the question is open", () => {
    const logo = new File(["logo"], "oak.png", { type: "image/png" });

    it("asks again about a draft another tab changed", async () => {
      open(draft);
      await userEvent.click(await button(copy.startNew));
      await question();
      const newer = { ...draft, communityContext: "We share a courtyard." };
      window.localStorage.setItem(
        CREATE_FLOW_ANONYMOUS_KEY,
        JSON.stringify(newer),
      );
      await agree();
      await question();
      expect(stored()).toEqual(newer);

      await userEvent.click(await button(keep));
      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
      expect(stored()).toEqual(newer);

      await userEvent.click(await button(copy.startNew));
      await agree();
      expect(await heading(copy.title)).toBeInTheDocument();
      expect(stored()).toBeNull();
    });

    it("asks again about a logo another tab added, and takes it along", async () => {
      open(draft);
      await userEvent.click(await button(copy.startNew));
      await question();
      vi.mocked(readPendingCommunityAvatarFile).mockResolvedValue(logo);
      await agree();
      await question();
      expect(clearPendingCommunityAvatarFile).not.toHaveBeenCalled();
      expect(stored()).toMatchObject(draft);

      await agree();
      expect(await heading(copy.title)).toBeInTheDocument();
      expect(clearPendingCommunityAvatarFile).toHaveBeenCalled();
    });

    it("keeps a logo that is still uploading off the new Rule", async () => {
      let upload!: ReturnType<typeof useCommunityLogoUpload>;
      function Upload() {
        const hook = useCommunityLogoUpload();
        useEffect(() => {
          upload = hook;
        });
        return null;
      }
      let finish = () => {};
      vi.mocked(uploadCreateFlowFile).mockReturnValue(
        new Promise((resolve) => {
          finish = () => resolve({ url: "/api/uploads/oak" } as never);
        }),
      );
      window.localStorage.setItem(
        CREATE_FLOW_ANONYMOUS_KEY,
        JSON.stringify(draft),
      );
      render(
        <CreateFlowLayoutClient>
          <InformationalScreen />
          <Upload />
        </CreateFlowLayoutClient>,
      );
      await heading("Oak Court");
      await act(async () => upload.start(logo));

      await userEvent.click(await button(copy.startNew));
      await agree();
      expect(await heading(copy.title)).toBeInTheDocument();
      await act(async () => {
        finish();
        await upload.settled();
      });
      expect(upload.status.kind).toBe("idle");
      expect(stored()?.communityAvatarUrl).toBeUndefined();
    });

    it("deletes the version a login's save made meanwhile, without asking twice", async () => {
      logIn();
      open(draft);
      await heading("Oak Court");
      vi.mocked(loadServerDraft).mockResolvedValue({ ok: true, draft: null });
      await userEvent.click(await button(copy.startNew));
      await question();
      vi.mocked(loadServerDraft).mockResolvedValue({
        ok: true,
        draft: {
          ...draft,
          communitySaveEmail: "maya@example.org",
          serverDraftRevision: revision,
        },
      });
      await agree();
      expect(await heading(copy.title)).toBeInTheDocument();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(deleteServerDraft).toHaveBeenCalledWith(revision, "u1");
    });

    it("asks again when the account got another draft meanwhile", async () => {
      logIn();
      open(draft);
      await heading("Oak Court");
      await userEvent.click(await button(copy.startNew));
      await question();
      vi.mocked(loadServerDraft).mockResolvedValue({
        ok: true,
        draft: accountDraft,
      });
      await agree();
      await question();
      expect(deleteServerDraft).not.toHaveBeenCalled();
      expect(stored()).toMatchObject(draft);

      await agree();
      expect(await heading(copy.title)).toBeInTheDocument();
      expect(deleteServerDraft).toHaveBeenCalledWith(revision, "u1");
    });
  });
});
