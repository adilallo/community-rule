import { useLayoutEffect } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import { TemplateCustomizeDialog } from "../../app/(app)/create/components/TemplateCustomizeDialog";
import {
  CommunityLogoUploadProvider,
  useCommunityLogoUpload,
} from "../../app/(app)/create/context/CommunityLogoUploadContext";
import { useCreateFlow } from "../../app/(app)/create/context/CreateFlowContext";
import { useCommunityCardStep } from "../../app/(app)/create/hooks/useCommunityCardStep";
import { CreateFlowTextFieldScreen } from "../../app/(app)/create/screens/text/CreateFlowTextFieldScreen";
import type {
  CreateFlowState,
  CreateFlowStep,
} from "../../app/(app)/create/types";
import {
  forgetCommunityCardVisit,
  startCommunityCardVisit,
} from "../../app/(app)/create/utils/communityCardVisit";
import {
  uploadCreateFlowFile,
  type UploadWatch,
} from "../../lib/create/uploadToServer";
import { DRAFT_KEY, ownCopy } from "../../lib/create/draftAccount";
import messages from "../../messages/en/index";
import { act, renderWithProviders, screen, waitFor } from "../utils/test-utils";

vi.mock("next/navigation", () => {
  const router = {
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  };
  return {
    useRouter: () => router,
    usePathname: () => "/create/community-save",
    useSearchParams: () => new URLSearchParams(),
  };
});
vi.mock("../../lib/create/uploadToServer", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/create/uploadToServer")>()),
  uploadCreateFlowFile: vi.fn(),
}));
vi.mock(
  "../../lib/create/createFlowUploadValidation",
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import("../../lib/create/createFlowUploadValidation")
    >()),
    validateCreateFlowUploadFile: vi.fn(async () => ({ ok: true })),
  }),
);

const words = messages.logoUpload;
const upload = messages.create.upload;
const save = messages.create.community.communitySave;
const file = new File(["oak"], "oak.png", { type: "image/png" });
const OLD = "/api/uploads/old";
const NEW = "/api/uploads/new";

let state: CreateFlowState;
let flow: ReturnType<typeof useCreateFlow>;
let logo: ReturnType<typeof useCommunityLogoUpload>;
let returnToCard: ReturnType<typeof useCommunityCardStep>;
let sent: UploadWatch;
let finish: () => Promise<void>;
let fail: () => Promise<void>;

function Probe({ step = "review" }: { step?: CreateFlowStep }) {
  const nextFlow = useCreateFlow();
  const nextLogo = useCommunityLogoUpload();
  const back = useCommunityCardStep(step, step === "review" ? null : "review");
  useLayoutEffect(() => {
    flow = nextFlow;
    state = nextFlow.state;
    logo = nextLogo;
    returnToCard = back;
  });
  return null;
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  forgetCommunityCardVisit();
  URL.createObjectURL = vi.fn(() => "blob:oak");
  URL.revokeObjectURL = vi.fn();
  vi.mocked(uploadCreateFlowFile)
    .mockReset()
    .mockImplementation(
      (_file, _purpose, _userId, watch) =>
        new Promise((resolve, reject) => {
          sent = watch!;
          finish = () => act(async () => resolve({ url: NEW } as never));
          fail = () => act(async () => reject(new Error("offline")));
        }),
    );
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string) =>
      Response.json(input.includes("session") ? { user: null } : { ok: true }),
    ),
  );
});

const pick = () => act(async () => logo.start(file));

describe("the draft's logo", () => {
  function open(draft: CreateFlowState) {
    const at = (step: CreateFlowStep) => (
      <CommunityLogoUploadProvider>
        <Probe step={step} />
      </CommunityLogoUploadProvider>
    );
    const { rerender } = renderWithProviders(at("review"));
    act(() => flow.replaceState(draft));
    return function editLogoFromCard() {
      startCommunityCardVisit("community-upload", state);
      rerender(at("community-upload"));
    };
  }
  const DRAFT = {
    title: "Oak Street Garden",
    communityAvatarUrl: OLD,
    previewSurfaceColor: "hsl(72, 92%, 89%)",
  };

  it("replaces the old one only when it is stored, and the card's color with it", async () => {
    open(DRAFT);
    await pick();
    expect(state).toMatchObject(DRAFT);
    await finish();
    expect(state.communityAvatarUrl).toBe(NEW);
    expect(state.communityAvatarFileName).toBe("oak.png");
    expect(state.previewSurfaceColor).toBeUndefined();
  });

  it("goes when it is removed, and so does one that is on its way", async () => {
    open(DRAFT);
    await pick();
    act(() => logo.remove());
    expect(sent.signal.aborted).toBe(true);
    await finish();
    expect(state.communityAvatarUrl).toBeUndefined();
    expect(state.previewSurfaceColor).toBeUndefined();
  });

  it("stays the old one after Back on a visit from the card", async () => {
    const editLogoFromCard = open(DRAFT);
    editLogoFromCard();
    await pick();
    act(() => returnToCard!({ keep: false }));
    expect(sent.signal.aborted).toBe(true);
    await finish();
    expect(state).toMatchObject(DRAFT);
  });

  it("stays after Back when it was picked before that visit", async () => {
    const editLogoFromCard = open(DRAFT);
    await pick();
    editLogoFromCard();
    await finish();
    act(() => returnToCard!({ keep: false }));
    expect(sent.signal.aborted).toBe(false);
    expect(state.communityAvatarUrl).toBe(NEW);
    expect(state.previewSurfaceColor).toBeUndefined();
  });
});

describe("a logo that is still being sent on the next step", () => {
  async function openSaveStep() {
    localStorage.setItem(
      "create-flow-anonymous",
      JSON.stringify({ title: "Oak Street Garden" }),
    );
    renderWithProviders(
      <CreateFlowLayoutClient>
        <Probe />
        <CreateFlowTextFieldScreen
          messageNamespace="create.community.communitySave"
          stateField="communitySaveEmail"
          maxLength={254}
          inputType="email"
          showCharacterCount={false}
        />
      </CreateFlowLayoutClient>,
    );
    await waitFor(() => expect(state.title).toBe("Oak Street Garden"));
    await pick();
    await userEvent.type(
      screen.getByRole("textbox", { name: save.inputLabel }),
      "ana@example.org",
    );
  }
  const draftsMailed = () =>
    vi
      .mocked(fetch)
      .mock.calls.filter(([url]) => String(url).includes("magic-link"))
      .map(([, init]) => JSON.stringify(JSON.parse(String(init?.body))));

  it("is in the draft that the link opens", async () => {
    await openSaveStep();
    await userEvent.click(
      screen.getByRole("button", { name: "Send the link" }),
    );
    expect(draftsMailed()).toEqual([]);
    await finish();
    await waitFor(() => expect(draftsMailed()).toHaveLength(1));
    expect(draftsMailed()[0]).toContain(NEW);
  });

  it("does not hold the link back when it fails, says so and can be sent again", async () => {
    await openSaveStep();
    await fail();
    expect(await screen.findByText(upload.logoFailedTitle)).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: words.tryAgain }));
    expect(screen.queryByText(upload.logoFailedTitle)).toBeNull();
    await userEvent.click(
      screen.getByRole("button", { name: "Send the link" }),
    );
    await fail();
    await waitFor(() => expect(draftsMailed()).toHaveLength(1));
    expect(draftsMailed()[0]).not.toContain("api/uploads");
  });
});

describe("a logo picked before the session has answered", () => {
  const ana = { id: "account-ana", email: "ana@example.org" };
  let answerSession: () => Promise<void>;

  beforeEach(() => {
    window.history.replaceState(null, "", "/create/community-save");
    vi.mocked(fetch).mockImplementation(async (input) => {
      if (!String(input).includes("session")) return Response.json({});
      return new Promise((resolve) => {
        answerSession = () =>
          act(async () => resolve(Response.json({ user: ana })));
      });
    });
    renderWithProviders(
      <CreateFlowLayoutClient>
        <Probe />
      </CreateFlowLayoutClient>,
    );
  });

  afterEach(() => window.history.replaceState(null, "", "/"));

  it.each(["before", "after"])(
    "is in the draft of the account when it is stored %s the answer",
    async (when) => {
      await pick();
      if (when === "before") await finish();
      await answerSession();
      if (when === "after") await finish();
      expect(state.communityAvatarUrl).toBe(NEW);
      await waitFor(() =>
        expect(localStorage.getItem(DRAFT_KEY + ownCopy(ana.id))).toContain(
          NEW,
        ),
      );
      expect(localStorage.getItem(DRAFT_KEY)).toBeNull();
    },
  );
});

describe("the logo in Customize", () => {
  const onContinue = vi.fn();
  const onClose = vi.fn();
  function open() {
    onContinue.mockClear();
    onClose.mockClear();
    renderWithProviders(
      <CommunityLogoUploadProvider>
        <Probe />
        <TemplateCustomizeDialog
          isOpen
          templateTitle="Consensus"
          valuesCount={3}
          cardsCount={10}
          initialTitle="Juniper Street"
          initialDescription=""
          initialPlace={{}}
          onClose={onClose}
          onContinue={onContinue}
        />
      </CommunityLogoUploadProvider>,
    );
  }
  const choose = () =>
    userEvent.upload(
      document.querySelector<HTMLInputElement>('input[type="file"]')!,
      file,
    );

  it("does not hold Continue back, and arrives after the dialog", async () => {
    open();
    expect(
      screen.getByRole("button", { name: words.upload }),
    ).toHaveAccessibleDescription(messages.logoUpload.fieldHint);
    await choose();
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(onContinue).toHaveBeenCalledTimes(1);
    await finish();
    expect(state.communityAvatarUrl).toBe(NEW);
  });

  it("is not sent on when the dialog is closed", async () => {
    open();
    await choose();
    await userEvent.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(sent.signal.aborted).toBe(true);
  });
});
