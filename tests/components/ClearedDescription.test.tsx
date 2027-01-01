import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import { FinalReviewScreen } from "../../app/(app)/create/screens/review/FinalReviewScreen";
import { CreateFlowTextFieldScreen } from "../../app/(app)/create/screens/text/CreateFlowTextFieldScreen";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  resetAnonymousDraftWriteTracking,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import {
  fetchAuthSession,
  loadPublishedRuleDetail,
  loadServerDraft,
  publishRule,
  updatePublishedRule,
} from "../../lib/create/api";
import { buildAppliedTemplateCreateFlowState } from "../../lib/create/applyTemplatePrefill";
import { createFlowStateForEditingPublishedRule } from "../../lib/create/beginEditingPublishedRule";
import {
  type StoredLastPublishedRule,
  writeLastPublishedRule,
} from "../../lib/create/lastPublishedRule";
import { createFlowStateSchema } from "../../lib/server/validation/createFlowSchemas";
import type { CreateFlowState } from "../../app/(app)/create/types";
import {
  act,
  cleanup,
  renderWithProviders as render,
  screen,
  waitFor,
  within,
} from "../utils/test-utils";

const nav = vi.hoisted(() => ({ pathname: "/create/final-review" }));

vi.mock("next/navigation", () => {
  const router = {
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  };
  return {
    useRouter: () => router,
    usePathname: () => nav.pathname,
    useSearchParams: () => new URLSearchParams(),
  };
});

vi.mock("../../lib/create/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/create/api")>()),
  fetchAuthSession: vi.fn(async () => ({ user: null })),
  publishRule: vi.fn(async () => ({
    ok: true as const,
    id: "rule-1",
    title: "Oak Park Commons",
  })),
  loadPublishedRuleDetail: vi.fn(),
  loadServerDraft: vi.fn(),
  updatePublishedRule: vi.fn(async () => ({ ok: true as const })),
}));

const WORDS = "We share a workshop.";

const DRAFT: CreateFlowState = {
  title: "Oak Park Commons",
  selectedCommunicationMethodIds: ["signal"],
  selectedMembershipMethodIds: ["open-admission"],
  selectedDecisionApproachIds: ["lazy-consensus"],
  selectedConflictManagementIds: ["conflict-ladder"],
  communicationMethodDetailsById: {
    signal: {
      corePrinciple: "We talk in the open.",
      logisticsAdmin: "Post in Signal.",
      codeOfConduct: "No pile-ons.",
    },
  },
  membershipMethodDetailsById: {
    "open-admission": {
      eligibility: "Anyone who shares the work.",
      joiningProcess: "Show up.",
      expectations: "Keep the keys.",
    },
  },
  decisionApproachDetailsById: {
    "lazy-consensus": {
      corePrinciple: "Silence is assent.",
      applicableScope: [],
      selectedApplicableScope: [],
      stepByStepInstructions: "Post the proposal.",
      objectionsDeadlocks: "A named block stops it.",
    },
  },
  conflictManagementDetailsById: {
    "conflict-ladder": {
      corePrinciple: "Start small.",
      applicableScope: [],
      selectedApplicableScope: [],
      processProtocol: "Talk, then mediate.",
      restorationFallbacks: "A panel if that fails.",
    },
  },
};

const storedDraft = (): CreateFlowState =>
  JSON.parse(window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}");

const pageAt = () => (
  <CreateFlowLayoutClient>
    {nav.pathname === "/create/community-context" ? (
      <CreateFlowTextFieldScreen
        messageNamespace="create.community.communityContext"
        stateField="communityContext"
        maxLength={200}
        mainAlign="center"
        multiline
        autoFocus
      />
    ) : nav.pathname === "/create/final-review" ? (
      <FinalReviewScreen />
    ) : nav.pathname === "/create/edit-rule" ? (
      <FinalReviewScreen variant="editPublished" />
    ) : (
      <div>step</div>
    )}
  </CreateFlowLayoutClient>
);

let view: ReturnType<typeof render>;

/** The stored draft is read once the session answer is in. */
async function load(path: string) {
  nav.pathname = path;
  view = render(pageAt());
  await act(async () => {});
}

async function goTo(path: string) {
  nav.pathname = path;
  view.rerender(pageAt());
  await act(async () => {});
}

async function reload() {
  view.unmount();
  resetAnonymousDraftWriteTracking();
  await load(nav.pathname);
}

async function writeOnReview(words: string) {
  const user = userEvent.setup();
  await user.click(await screen.findByTestId("rule-description-edit"));
  const dialog = await screen.findByRole("dialog");
  const box = within(dialog).getByRole("textbox");
  await user.clear(box);
  if (words) await user.type(box, words);
  await user.click(within(dialog).getByRole("button", { name: "Save" }));
  await waitFor(() =>
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
  );
}

async function clearInStep(words: string) {
  const box = await screen.findByRole("textbox");
  await waitFor(() => expect(box).toHaveValue(words));
  await userEvent.clear(box);
  act(() => box.blur());
  expect(box).toHaveValue("");
}

async function finish() {
  await goTo("/create/confirm-stakeholders");
  const button = await screen.findByRole("button", {
    name: "Finish without inviting",
  });
  await waitFor(() => expect(button).toBeEnabled());
  await userEvent.click(button);
  await waitFor(() => expect(publishRule).toHaveBeenCalledTimes(1));
  return vi.mocked(publishRule).mock.calls[0][0];
}

beforeEach(() => {
  window.localStorage.clear();
  sessionStorage.clear();
  resetAnonymousDraftWriteTracking();
  vi.mocked(fetchAuthSession).mockReset().mockResolvedValue({ user: null });
  vi.mocked(loadServerDraft).mockReset();
  vi.mocked(publishRule).mockClear();
  vi.mocked(updatePublishedRule).mockClear();
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  window.localStorage.clear();
  sessionStorage.clear();
});

const seed = (draft: CreateFlowState) =>
  window.localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(draft));

describe("a description written on Review and cleared in its step", () => {
  beforeEach(async () => {
    seed({ ...DRAFT, communityContext: "A first try." });
    await load("/create/final-review");
    await writeOnReview(WORDS);
    await goTo("/create/community-context");
    await clearInStep(WORDS);
    expect(storedDraft().communityContext).toBe("");
  });

  it("stays cleared in the finished Rule", async () => {
    const sent = await finish();
    expect(JSON.stringify(sent)).not.toContain(WORDS);
    expect(sent.summary).toBeUndefined();
  });

  it("stays cleared after a reload", async () => {
    await reload();
    expect(await screen.findByRole("textbox")).toHaveValue("");
    const sent = await finish();
    expect(JSON.stringify(sent)).not.toContain(WORDS);
    expect(sent.summary).toBeUndefined();
  });
});

describe("a description cleared in a draft from elsewhere", () => {
  it("stays cleared when the draft comes back from the account", async () => {
    const person = { id: "user-1", email: "maya@example.org" };
    vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "true");
    vi.mocked(fetchAuthSession).mockResolvedValue({ user: person });
    const saved = createFlowStateSchema.parse({
      ...DRAFT,
      communityContext: "",
      summary: WORDS,
      currentStep: "community-context",
    });
    expect(saved).toMatchObject({ communityContext: "", summary: WORDS });
    vi.mocked(loadServerDraft).mockResolvedValue({
      ok: true,
      draft: JSON.parse(JSON.stringify(saved)),
    });
    await load("/create/community-context");
    expect(loadServerDraft).toHaveBeenCalledOnce();
    expect(await screen.findByRole("textbox")).toHaveValue("");
    const sent = await finish();
    expect(JSON.stringify(sent)).not.toContain(WORDS);
    expect(sent.summary).toBeUndefined();
  });

  it.each(["its step", "Review"])(
    "stays cleared when a template's draft had it taken out in %s",
    async (place) => {
      seed({
        ...DRAFT,
        ...buildAppliedTemplateCreateFlowState({
          slug: "consensus",
          body: {},
          mode: place === "Review" ? "customize" : "useWithoutChanges",
          identity: { title: DRAFT.title, communityContext: WORDS },
        }),
      });
      if (place === "Review") {
        await load("/create/final-review");
        await writeOnReview("");
      } else {
        await load("/create/community-context");
        await clearInStep(WORDS);
      }
      const sent = await finish();
      expect(JSON.stringify(sent)).not.toContain(WORDS);
      expect(sent.summary).toBeUndefined();
    },
  );
});

const FINISHED: StoredLastPublishedRule = {
  id: "rule-1",
  title: "Oak Park Commons",
  summary: WORDS,
  document: {
    sections: [
      {
        categoryName: "Overview",
        entries: [{ title: "Community", body: WORDS }],
      },
    ],
    coreValues: [
      { chipId: "care", label: "Care", meaning: "We check in.", signals: "" },
    ],
  },
};

describe.each<[string, StoredLastPublishedRule]>([
  ["a finished Rule", FINISHED],
  ["a copy", { ...FINISHED, copiedFromTitle: "Mill Lane Commons" }],
])("the description of %s opened with Edit", (_, rule) => {
  it.each(["Review's dialog", "its step"])(
    "stays away when it was cleared in %s",
    async (place) => {
      vi.mocked(loadPublishedRuleDetail).mockResolvedValue({
        ok: true,
        detail: { viewerIsOwner: true, rule },
      } as never);
      writeLastPublishedRule(rule);
      seed(createFlowStateForEditingPublishedRule(rule));
      if (place === "its step") {
        await load("/create/community-context");
        await clearInStep(WORDS);
        await goTo("/create/edit-rule");
      } else {
        await load("/create/edit-rule");
        await writeOnReview("");
      }
      await reload();
      const save = await screen.findByRole("button", { name: "Save changes" });
      await waitFor(() => expect(save).toBeEnabled());
      await userEvent.click(save);
      await waitFor(() => expect(updatePublishedRule).toHaveBeenCalledOnce());
      const [, sent] = vi.mocked(updatePublishedRule).mock.calls[0];
      expect(JSON.stringify(sent)).not.toContain(WORDS);
      expect(sent.summary ?? null).toBeNull();

      const again = createFlowStateForEditingPublishedRule({
        ...rule,
        summary: sent.summary ?? null,
        document: sent.document as Record<string, unknown>,
      });
      expect(again.communityContext).toBeUndefined();
      expect(again.summary).toBeUndefined();
    },
  );
});

describe("a draft that has its description only as a summary", () => {
  beforeEach(async () => {
    seed({ ...DRAFT, summary: WORDS });
    await load("/create/community-context");
  });

  it("keeps the words when its step was only looked at", async () => {
    const box = await screen.findByRole("textbox");
    await userEvent.click(box);
    act(() => box.blur());
    expect(storedDraft().communityContext).toBeUndefined();
    expect((await finish()).summary).toBe(WORDS);
  });

  it("gives them up when something was typed and taken out", async () => {
    await userEvent.type(await screen.findByRole("textbox"), "We");
    await clearInStep("We");
    expect((await finish()).summary).toBeUndefined();
  });
});
