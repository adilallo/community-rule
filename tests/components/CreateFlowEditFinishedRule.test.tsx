import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import { useCreateFlow } from "../../app/(app)/create/context/CreateFlowContext";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  resetAnonymousDraftWriteTracking,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import { createFlowStateForEditingPublishedRule } from "../../lib/create/beginEditingPublishedRule";
import {
  readLastPublishedRule,
  writeLastPublishedRule,
} from "../../lib/create/lastPublishedRule";
import { readLogoDraft } from "../../lib/create/logoDraft";
import {
  createFlowStateFromPublishedRule,
  createFlowStateOpenedWithTodaysWords,
} from "../../lib/create/publishedDocumentToCreateFlowState";
import type { CreateFlowState } from "../../app/(app)/create/types";
import {
  changingSteps,
  finishedRule as finishedRuleFrom,
  olderDecisionsRule,
} from "../fixtures/olderFinishedRule";
import {
  act,
  cleanup,
  renderWithProviders as render,
  screen,
} from "../utils/test-utils";

const loadPublishedRuleDetail = vi.hoisted(() => vi.fn());

const nav = vi.hoisted(() => ({
  pathname: "/create/edit-rule",
  search: "",
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => nav.pathname,
  useSearchParams: () => new URLSearchParams(nav.search),
}));

vi.mock("../../lib/create/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/create/api")>()),
  fetchAuthSession: vi.fn(async () => ({ user: null })),
  loadPublishedRuleDetail,
}));

const ruleInThisTab = async () => ({
  ok: true,
  detail: { viewerIsOwner: true, rule: readLastPublishedRule() },
});
loadPublishedRuleDetail.mockImplementation(ruleInThisTab);

const OWN_CARD = "b7c0a9f3-0000-4000-8000-000000000001";

const finishedRule = {
  id: "rule-1",
  title: "Oak Park Commons",
  summary: "We share a workshop.",
  document: {
    coreValues: [
      { chipId: "ecology", label: "Ecology", meaning: "", signals: "" },
    ],
    methodSelections: {
      communication: [
        {
          id: "signal",
          label: "Signal",
          sections: {
            corePrinciple: "",
            logisticsAdmin: "",
            codeOfConduct: "",
          },
        },
        {
          id: OWN_CARD,
          label: "Shed noticeboard",
          sections: {
            corePrinciple: "",
            logisticsAdmin: "",
            codeOfConduct: "",
          },
        },
      ],
      membership: [
        {
          id: "open-admission",
          label: "Open Admission",
          sections: { eligibility: "", joiningProcess: "", expectations: "" },
        },
      ],
    },
  },
};

function Probe({ edit }: { edit: Partial<CreateFlowState> }) {
  const { state, updateState } = useCreateFlow();
  return (
    <>
      <output>{JSON.stringify(state)}</output>
      <button type="button" onClick={() => updateState(edit)}>
        Change it
      </button>
    </>
  );
}

/** The stored draft is read once the session answer is in. */
async function renderFlow(edit: Partial<CreateFlowState> = {}) {
  const view = render(
    <CreateFlowLayoutClient>
      <Probe edit={edit} />
    </CreateFlowLayoutClient>,
  );
  await act(async () => {});
  return view;
}

const onScreen = (): CreateFlowState =>
  JSON.parse(document.querySelector("output")?.textContent ?? "{}");

const storedDraft = (): CreateFlowState =>
  JSON.parse(window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}");

describe.each(["edit-rule", "final-review"])(
  "editing a finished Rule on %s",
  (step) => {
    beforeEach(() => {
      nav.pathname = `/create/${step}`;
      window.localStorage.clear();
      sessionStorage.clear();
      resetAnonymousDraftWriteTracking();
      writeLastPublishedRule(finishedRule);
      window.localStorage.setItem(
        CREATE_FLOW_ANONYMOUS_KEY,
        JSON.stringify(createFlowStateForEditingPublishedRule(finishedRule)),
      );
    });

    afterEach(() => {
      cleanup();
      window.localStorage.clear();
      sessionStorage.clear();
    });

    it.each<[string, Partial<CreateFlowState>]>([
      ["one card of two", { selectedCommunicationMethodIds: [OWN_CARD] }],
      [
        "the community's own card",
        {
          selectedCommunicationMethodIds: ["signal"],
          customMethodCardMetaById: {},
        },
      ],
      ["the only card in a part", { selectedMembershipMethodIds: [] }],
      [
        "every card and value",
        {
          selectedCoreValueIds: [],
          selectedCommunicationMethodIds: [],
          selectedMembershipMethodIds: [],
        },
      ],
    ])(
      "keeps a new name and %s taken out, also after a reload",
      async (_, removal) => {
        const edit = { title: "Oak Park Workshop", ...removal };
        const { unmount } = await renderFlow(edit);
        expect(onScreen().title).toBe("Oak Park Commons");
        await userEvent.click(
          screen.getByRole("button", { name: "Change it" }),
        );
        expect(onScreen()).toMatchObject(edit);
        expect(storedDraft()).toMatchObject(edit);

        unmount();
        resetAnonymousDraftWriteTracking();
        await renderFlow();
        expect(onScreen()).toMatchObject(edit);
        expect(storedDraft()).toMatchObject(edit);
      },
    );
  },
);

describe("a draft opened before finished Rules kept their words", () => {
  const older = olderDecisionsRule(0);

  beforeEach(() => {
    window.localStorage.clear();
    sessionStorage.clear();
    resetAnonymousDraftWriteTracking();
    writeLastPublishedRule(older);
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({
        ...createFlowStateOpenedWithTodaysWords(older),
        title: "Elm Street Pantry",
      }),
    );
  });

  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    sessionStorage.clear();
  });

  // Save & exit saves the Rule from any step.
  it.each([
    "edit-rule",
    "final-review",
    "decision-approaches",
    "informational",
  ])("gets the Rule's own words back on %s", async (step) => {
    nav.pathname = `/create/${step}`;
    await renderFlow();
    const saved = finishedRuleFrom(onScreen());
    const kept = finishedRuleFrom(
      createFlowStateFromPublishedRule(older) as CreateFlowState,
    );
    expect(saved.title).toBe("Elm Street Pantry");
    expect(saved.document).toEqual(kept.document);
    expect(changingSteps(saved)).toBe(changingSteps(older));
    expect(storedDraft()).toHaveProperty("cardsKeepingStoredWords");
  });
});

describe("a draft opened before that, in a tab that has no copy of the Rule", () => {
  const older = olderDecisionsRule(0);

  beforeEach(() => {
    window.localStorage.clear();
    sessionStorage.clear();
    resetAnonymousDraftWriteTracking();
    nav.pathname = "/create/decision-approaches";
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify(createFlowStateOpenedWithTodaysWords(older)),
    );
  });

  afterEach(() => {
    cleanup();
    loadPublishedRuleDetail.mockImplementation(ruleInThisTab);
    window.localStorage.clear();
  });

  it("gets the Rule's own words from the server", async () => {
    loadPublishedRuleDetail.mockResolvedValue({
      ok: true,
      detail: { rule: older, viewerIsOwner: true },
    });
    await renderFlow();
    expect(loadPublishedRuleDetail).toHaveBeenCalledWith(older.id);
    expect(changingSteps(finishedRuleFrom(onScreen()))).toBe(
      changingSteps(older),
    );
  });

  it("stays as it is while the Rule cannot be read", async () => {
    loadPublishedRuleDetail.mockResolvedValue({ ok: false, reason: "failed" });
    await renderFlow();
    expect(onScreen().editingPublishedRuleId).toBe(older.id);
    expect(onScreen()).not.toHaveProperty("cardsKeepingStoredWords");
  });
});

describe("opening Edit your Rule without a stored draft", () => {
  it("fills everything in from the finished Rule", async () => {
    nav.pathname = "/create/edit-rule";
    window.localStorage.clear();
    resetAnonymousDraftWriteTracking();
    writeLastPublishedRule(finishedRule);
    await renderFlow();
    expect(onScreen()).toMatchObject({
      title: "Oak Park Commons",
      selectedCoreValueIds: ["ecology"],
      selectedCommunicationMethodIds: ["signal", OWN_CARD],
      selectedMembershipMethodIds: ["open-admission"],
    });
  });
});

describe("opening a finished Rule by its address over another draft", () => {
  const OLD_LOGO = {
    communityAvatarUrl: "/api/uploads/old-logo",
    communityAvatarFileName: "old-logo.png",
  };
  const withLogo = {
    ...finishedRule,
    document: {
      ...finishedRule.document,
      communityAvatarUrl: "/api/uploads/own-logo",
    },
  };

  beforeEach(() => {
    window.localStorage.clear();
    sessionStorage.clear();
    resetAnonymousDraftWriteTracking();
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({ title: "Mill Lane Tenants", ...OLD_LOGO }),
    );
  });

  afterEach(() => {
    nav.search = "";
    cleanup();
    window.localStorage.clear();
    sessionStorage.clear();
  });

  it.each([
    ["Edit your Rule", "edit-rule", ""],
    ["Invite", "confirm-stakeholders", "manageStakeholders=1"],
  ])(
    "does not give it the other draft's logo on %s",
    async (_, step, query) => {
      nav.pathname = `/create/${step}`;
      nav.search = query;
      writeLastPublishedRule(finishedRule);
      const before = readLogoDraft();
      await renderFlow();
      expect(onScreen().title).toBe("Oak Park Commons");
      expect(onScreen()).not.toHaveProperty("communityAvatarUrl");
      expect(onScreen()).not.toHaveProperty("communityAvatarFileName");
      expect(storedDraft()).not.toHaveProperty("communityAvatarUrl");
      // A file still staged, or on its way up, is nobody's either.
      expect(readLogoDraft()).not.toBe(before);
    },
  );

  it("keeps the Rule's own logo", async () => {
    nav.pathname = "/create/edit-rule";
    writeLastPublishedRule(withLogo);
    await renderFlow();
    expect(onScreen().communityAvatarUrl).toBe("/api/uploads/own-logo");
    expect(onScreen()).not.toHaveProperty("communityAvatarFileName");
  });

  it("keeps a logo picked for this Rule, also after a reload", async () => {
    nav.pathname = "/create/edit-rule";
    writeLastPublishedRule(withLogo);
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({
        ...createFlowStateForEditingPublishedRule(withLogo),
        ...OLD_LOGO,
      }),
    );
    const before = readLogoDraft();
    await renderFlow();
    expect(onScreen()).toMatchObject(OLD_LOGO);
    expect(readLogoDraft()).toBe(before);
  });
});
