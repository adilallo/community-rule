import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  resetAnonymousDraftWriteTracking,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import type { CreateFlowState } from "../../app/(app)/create/types";
import {
  deleteServerDraft,
  fetchAuthSession,
  loadPublishedRuleDetail,
  loadServerDraft,
  publishRule,
  updatePublishedRule,
} from "../../lib/create/api";
import { createFlowStateForEditingPublishedRule } from "../../lib/create/beginEditingPublishedRule";
import { draftStorage } from "../../lib/create/draftAccount";
import { communicationPresetFor } from "../../lib/create/finalReviewChipPresets";
import { pickedCardIdsInDeckOrder } from "../../lib/create/methodCardDisplayOrder";
import {
  readLastPublishedRule,
  writeLastPublishedRule,
} from "../../lib/create/lastPublishedRule";
import { createFlowStateSchema } from "../../lib/server/validation/createFlowSchemas";
import messages from "../../messages/en/index";
import {
  act,
  cleanup,
  renderWithProviders as render,
  screen,
  waitFor,
} from "../utils/test-utils";

const nav = vi.hoisted(() => ({ path: "/create/edit-rule" }));
const router = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  prefetch: vi.fn(),
  back: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => nav.path,
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("../../lib/create/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/create/api")>()),
  deleteServerDraft: vi.fn(),
  fetchAuthSession: vi.fn(),
  loadPublishedRuleDetail: vi.fn(),
  loadServerDraft: vi.fn(),
  publishRule: vi.fn(),
  updatePublishedRule: vi.fn(),
}));

const copy = messages.create.draftHydration;
const RULE = {
  id: "rule-1",
  title: "Fern Street Garden",
  summary: "We grow food on a shared lot.",
  document: {
    coreValues: [
      { chipId: "care", label: "Care", meaning: "We check in.", signals: "" },
    ],
  },
};
const SAVED_AT = "2026-12-20T10:00:00.000Z";
const EDIT: CreateFlowState = {
  ...createFlowStateForEditingPublishedRule(RULE),
  title: "Fern Street Farm",
  serverDraftRevision: SAVED_AT,
};

type Loaded = Awaited<ReturnType<typeof loadPublishedRuleDetail>>;
const answersWith = (title: string, viewerIsOwner = true) =>
  ({
    ok: true,
    detail: { viewerIsOwner, rule: { ...RULE, title } },
  }) as unknown as Loaded;
const GONE: Loaded = { ok: false, reason: "notFound" };
const FAULT: Loaded = { ok: false, reason: "failed" };

const stored = (): CreateFlowState =>
  JSON.parse(draftStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}");
const save = () => screen.getByRole("button", { name: "Save changes" });
const openPage = () =>
  render(
    <CreateFlowLayoutClient>
      <div>step</div>
    </CreateFlowLayoutClient>,
  );
const wentTo = () => router.replace.mock.calls.map(([href]) => href);

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  resetAnonymousDraftWriteTracking();
  vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "true");
  router.push.mockReset();
  router.replace.mockReset();
  nav.path = "/create/edit-rule";
  vi.mocked(fetchAuthSession)
    .mockReset()
    .mockResolvedValue({ user: { id: "u1", email: "ada@example.org" } });
  vi.mocked(loadServerDraft)
    .mockReset()
    .mockResolvedValue({ ok: true, draft: EDIT });
  vi.mocked(loadPublishedRuleDetail)
    .mockReset()
    .mockResolvedValue(answersWith(RULE.title));
  vi.mocked(updatePublishedRule).mockReset().mockResolvedValue({ ok: true });
  vi.mocked(deleteServerDraft).mockReset().mockResolvedValue(true);
  vi.mocked(publishRule)
    .mockReset()
    .mockResolvedValue({ ok: true, id: "rule-2", title: RULE.title });
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  localStorage.clear();
  sessionStorage.clear();
});

describe("a saved edit opened in a tab that does not hold its Rule", () => {
  it("loads the Rule, keeps the changes and saves them to it", async () => {
    openPage();
    await waitFor(() => expect(save()).toBeEnabled());
    expect(readLastPublishedRule()?.title).toBe("Fern Street Garden");
    expect(stored()).toMatchObject({
      title: "Fern Street Farm",
      editingPublishedRuleId: "rule-1",
    });
    expect(loadPublishedRuleDetail).toHaveBeenCalledTimes(1);
    expect(router.replace).not.toHaveBeenCalled();

    await userEvent.click(save());
    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith(
        "/create/completed?ruleId=rule-1&saved=1",
      ),
    );
    expect(updatePublishedRule).toHaveBeenCalledWith(
      "rule-1",
      expect.objectContaining({ title: "Fern Street Farm" }),
    );
    expect(vi.mocked(deleteServerDraft).mock.calls).toEqual([[SAVED_AT, "u1"]]);
  });

  it("keeps the cards in the Rule's own order, not the library's", async () => {
    const order = ["signal", "discourse-forum", "how-we-run-meetings"];
    const rule = {
      ...RULE,
      document: {
        ...RULE.document,
        methodSelections: {
          communication: order.map((id) => ({
            id,
            label: id,
            sections: communicationPresetFor(id),
          })),
        },
      },
    };
    const edit = {
      ...createFlowStateForEditingPublishedRule(rule),
      title: "Fern Street Farm",
    };
    const draft = createFlowStateSchema.parse(
      JSON.parse(JSON.stringify(edit)),
    ) as CreateFlowState;
    vi.mocked(loadServerDraft).mockResolvedValue({ ok: true, draft });
    vi.mocked(loadPublishedRuleDetail).mockResolvedValue({
      ok: true,
      detail: { viewerIsOwner: true, rule },
    } as unknown as Loaded);
    openPage();
    await waitFor(() => expect(save()).toBeEnabled());
    expect(stored().storedCardIds).toEqual(order);
    expect(pickedCardIdsInDeckOrder(stored(), "communication")).toEqual(order);
    expect(
      pickedCardIdsInDeckOrder(
        { ...stored(), storedCardIds: undefined },
        "communication",
      ),
    ).not.toEqual(order);

    await userEvent.click(save());
    await waitFor(() => expect(updatePublishedRule).toHaveBeenCalled());
    const [, saved] = vi.mocked(updatePublishedRule).mock.calls[0];
    expect(
      (
        saved.document as {
          methodSelections: { communication: Array<{ id: string }> };
        }
      ).methodSelections.communication.map(({ id }) => id),
    ).toEqual(order);
  });

  it("keeps Save changes off and the changes safe when the Rule does not load, until Try again", async () => {
    vi.mocked(loadPublishedRuleDetail).mockResolvedValueOnce(FAULT);
    openPage();
    expect(await screen.findByText(copy.ruleNotLoadedTitle)).toBeVisible();
    expect(screen.getByText(copy.ruleNotLoadedDescription)).toBeVisible();
    expect(save()).toBeDisabled();
    expect(stored()).toMatchObject({
      title: "Fern Street Farm",
      editingPublishedRuleId: "rule-1",
    });

    await userEvent.click(
      screen.getByRole("button", { name: copy.loadFailedRetry }),
    );
    await waitFor(() => expect(save()).toBeEnabled());
    expect(screen.queryByText(copy.ruleNotLoadedTitle)).toBeNull();
    expect(stored().title).toBe("Fern Street Farm");
  });

  it.each([
    ["was deleted", GONE],
    ["belongs to someone else", answersWith("Fern Street Garden", false)],
  ])(
    "changes nothing when the Rule %s, until the changes are taken for a new Rule",
    async (_name, answer) => {
      vi.mocked(loadPublishedRuleDetail).mockResolvedValue(answer);
      openPage();
      expect(await screen.findByText(copy.ruleClosedTitle)).toBeVisible();
      expect(screen.getByText(copy.ruleClosedDescription)).toBeVisible();
      expect(save()).toBeDisabled();
      expect(stored()).toMatchObject({
        title: "Fern Street Farm",
        editingPublishedRuleId: "rule-1",
      });
      expect(router.replace).not.toHaveBeenCalled();
      expect(deleteServerDraft).not.toHaveBeenCalled();

      await userEvent.click(
        screen.getByRole("button", { name: copy.ruleClosedUseForNewRule }),
      );
      await waitFor(() => expect(wentTo()).toEqual(["/create/final-review"]));
      expect(stored().title).toBe("Fern Street Farm");
      expect(stored()).not.toHaveProperty("editingPublishedRuleId");
      expect(updatePublishedRule).not.toHaveBeenCalled();
    },
  );

  it("takes no logo along that belongs to someone else's Rule, but one added since", async () => {
    const oldLogo = "/api/uploads/11111111-1111-4111-8111-111111111111";
    const newLogo = "/api/uploads/22222222-2222-4222-8222-222222222222";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 200 })),
    );
    vi.mocked(loadPublishedRuleDetail).mockResolvedValue({
      ok: true,
      detail: {
        viewerIsOwner: false,
        rule: {
          ...RULE,
          document: { ...RULE.document, communityAvatarUrl: oldLogo },
        },
      },
    } as unknown as Loaded);
    for (const [logo, isKept] of [
      [oldLogo, false],
      [newLogo, true],
    ] as const) {
      localStorage.clear();
      router.replace.mockReset();
      vi.mocked(loadServerDraft).mockResolvedValue({
        ok: true,
        draft: { ...EDIT, communityAvatarUrl: logo },
      });
      openPage();
      await userEvent.click(
        await screen.findByRole("button", {
          name: copy.ruleClosedUseForNewRule,
        }),
      );
      await waitFor(() => expect(wentTo()).toEqual(["/create/final-review"]));
      expect(stored().communityAvatarUrl).toBe(isKept ? logo : undefined);
      cleanup();
    }
    vi.unstubAllGlobals();
  });

  it("does nothing to the page when the account's draft did not load", async () => {
    vi.mocked(loadServerDraft).mockResolvedValue({ ok: false });
    openPage();
    expect(await screen.findByText(copy.loadFailedTitle)).toBeVisible();
    expect(save()).toBeDisabled();
    expect(router.replace).not.toHaveBeenCalled();
    expect(loadPublishedRuleDetail).not.toHaveBeenCalled();
  });

  it("leaves for the finished page when there is nothing to edit", async () => {
    vi.mocked(loadServerDraft).mockResolvedValue({ ok: true, draft: null });
    openPage();
    await waitFor(() => expect(wentTo()).toContain("/create/completed"));
  });

  it("asks for no other Rule when the one to edit is gone", async () => {
    localStorage.clear();
    writeLastPublishedRule(RULE);
    vi.mocked(loadServerDraft).mockResolvedValue({ ok: true, draft: null });
    vi.mocked(loadPublishedRuleDetail).mockResolvedValue({
      ok: true,
      detail: { viewerIsOwner: false, rule: RULE },
    } as unknown as Loaded);
    openPage();
    await waitFor(() =>
      expect(wentTo()).toEqual(["/create/completed?closed=1"]),
    );
    expect(readLastPublishedRule()).toBeNull();
  });
});

describe("the tab the edit was started in", () => {
  beforeEach(() => {
    writeLastPublishedRule(RULE);
    localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(EDIT));
  });

  it("shows the changes at once, and saves only after the server's answer", async () => {
    let answer: (_loaded: Loaded) => void = () => {};
    vi.mocked(loadPublishedRuleDetail).mockReturnValueOnce(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );
    openPage();
    await waitFor(() => expect(loadPublishedRuleDetail).toHaveBeenCalled());
    expect(stored().title).toBe("Fern Street Farm");
    expect(save()).toBeDisabled();
    await act(async () => answer(answersWith(RULE.title)));
    await waitFor(() => expect(save()).toBeEnabled());
  });

  it("keeps Save changes off and the changes safe when the check fails, until Try again", async () => {
    vi.mocked(loadPublishedRuleDetail).mockResolvedValueOnce(FAULT);
    openPage();
    expect(await screen.findByText(copy.ruleNotLoadedTitle)).toBeVisible();
    expect(save()).toBeDisabled();
    expect(stored().title).toBe("Fern Street Farm");
    await userEvent.click(
      screen.getByRole("button", { name: copy.loadFailedRetry }),
    );
    await waitFor(() => expect(save()).toBeEnabled());
    expect(screen.queryByText(copy.ruleNotLoadedTitle)).toBeNull();
    expect(stored().title).toBe("Fern Street Farm");
  });

  it.each([
    ["was deleted", GONE],
    ["belongs to someone else", answersWith("Fern Street Garden", false)],
  ])(
    "turns Save changes off and keeps everything when the Rule %s",
    async (_name, answer) => {
      vi.mocked(loadPublishedRuleDetail).mockResolvedValue(answer);
      openPage();
      expect(await screen.findByText(copy.ruleClosedTitle)).toBeVisible();
      expect(save()).toBeDisabled();
      expect(stored()).toMatchObject({
        title: "Fern Street Farm",
        editingPublishedRuleId: "rule-1",
      });
      expect(readLastPublishedRule()?.id).toBe("rule-1");
      expect(router.replace).not.toHaveBeenCalled();
    },
  );

  it("shows the newer Rule, not its old copy, when another tab saved the changes", async () => {
    localStorage.clear();
    vi.mocked(loadServerDraft).mockResolvedValue({ ok: true, draft: null });
    vi.mocked(loadPublishedRuleDetail).mockResolvedValue(
      answersWith("Fern Street Farm"),
    );
    openPage();
    await waitFor(() => expect(save()).toBeEnabled());
    await waitFor(() => expect(stored().title).toBe("Fern Street Farm"));
    expect(readLastPublishedRule()?.title).toBe("Fern Street Farm");
  });

  describe("when the page took its owner for a guest and the login then ended", () => {
    const pressSave = async (ownerEmail: string | null) => {
      vi.mocked(fetchAuthSession).mockResolvedValueOnce({
        user: null,
        failed: true,
      });
      vi.mocked(loadPublishedRuleDetail).mockResolvedValueOnce({
        ok: true,
        detail: { viewerIsOwner: true, rule: { ...RULE, ownerEmail } },
      } as unknown as Loaded);
      openPage();
      await waitFor(() => expect(save()).toBeEnabled());

      vi.mocked(fetchAuthSession).mockResolvedValue({ user: null });
      vi.mocked(loadPublishedRuleDetail).mockResolvedValue(GONE);
      await userEvent.click(save());
    };

    it.each([
      ["finished while logged in", { ownerEmail: "ada@example.org" }],
      ["finished as a guest and put on the account later", {}],
    ])("asks for a login to save a Rule %s", async (_name, kept) => {
      writeLastPublishedRule({ ...RULE, ...kept });
      await pressSave("ada@example.org");

      expect(
        await screen.findByRole("dialog", { name: "Log in to CommunityRule" }),
      ).toBeVisible();
      expect(publishRule).not.toHaveBeenCalled();
      expect(router.push).not.toHaveBeenCalled();
      expect(router.replace).not.toHaveBeenCalled();
      expect(stored()).toMatchObject({
        title: "Fern Street Farm",
        editingPublishedRuleId: "rule-1",
      });
    });

    it("makes a new Rule for a guest whose browser may not change theirs any more", async () => {
      await pressSave(null);

      await waitFor(() => expect(publishRule).toHaveBeenCalledTimes(1));
      expect(screen.queryByRole("dialog")).toBeNull();
    });
  });
});

it("says the same on the last step, where the press goes on without the old Rule", async () => {
  vi.mocked(loadPublishedRuleDetail).mockResolvedValue(GONE);
  nav.path = "/create/final-review";
  localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(EDIT));
  openPage();
  expect(await screen.findByText(copy.ruleClosedTitle)).toBeVisible();
  expect(stored().editingPublishedRuleId).toBe("rule-1");
  await userEvent.click(
    screen.getByRole("button", { name: copy.ruleClosedUseForNewRule }),
  );
  await waitFor(() =>
    expect(screen.queryByText(copy.ruleClosedTitle)).toBeNull(),
  );
  expect(stored()).not.toHaveProperty("editingPublishedRuleId");
  expect(stored().title).toBe("Fern Street Farm");
});

describe("a Rule somebody saved after the edit was started", () => {
  const newer = {
    ...answersWith(RULE.title),
    detail: {
      viewerIsOwner: true,
      rule: { ...RULE, summary: "We grow food and flowers." },
    },
  } as unknown as Loaded;
  const warning = () => screen.queryByText(copy.ruleNewerTitle);

  it("warns in a new tab, and still saves", async () => {
    vi.mocked(loadPublishedRuleDetail).mockResolvedValue(newer);
    openPage();
    expect(await screen.findByText(copy.ruleNewerTitle)).toBeVisible();
    expect(screen.getByText(copy.ruleNewerDescription)).toBeVisible();
    expect(stored().title).toBe("Fern Street Farm");
    await userEvent.click(save());
    await waitFor(() => expect(updatePublishedRule).toHaveBeenCalled());
  });

  it("warns in the tab the edit was started in, and not again once it was read", async () => {
    writeLastPublishedRule(RULE);
    localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(EDIT));
    vi.mocked(loadPublishedRuleDetail).mockResolvedValue(newer);
    openPage();
    expect(await screen.findByText(copy.ruleNewerTitle)).toBeVisible();
    expect(readLastPublishedRule()?.summary).toBe("We grow food and flowers.");
    await userEvent.click(
      screen.getByRole("button", { name: /close|dismiss/i }),
    );
    await waitFor(() => expect(warning()).toBeNull());
    expect(stored().title).toBe("Fern Street Farm");

    cleanup();
    vi.mocked(loadPublishedRuleDetail).mockClear();
    openPage();
    await waitFor(() => expect(loadPublishedRuleDetail).toHaveBeenCalled());
    await waitFor(() => expect(save()).toBeEnabled());
    expect(warning()).toBeNull();
  });

  it("says nothing when only the agreement or who can read it changed", async () => {
    vi.mocked(loadPublishedRuleDetail).mockResolvedValue({
      ok: true,
      detail: {
        viewerIsOwner: true,
        rule: {
          ...RULE,
          updatedAt: "2026-12-25T10:00:00.000Z",
          visibility: "shared_by_link",
          agreement: { recorded: true, date: "25 April 2027", how: null },
        },
      },
    } as unknown as Loaded);
    openPage();
    await waitFor(() => expect(save()).toBeEnabled());
    expect(warning()).toBeNull();
  });

  it("says nothing when the first tab's copy still has a section of something not in the Rule", async () => {
    const kept = {
      ...RULE,
      document: {
        ...RULE.document,
        customMethodCardFieldBlocksById: {
          "tool-library": [
            {
              kind: "text",
              id: "b-loans",
              blockTitle: "Loans",
              placeholderText: "Two weeks at a time.",
            },
          ],
        },
      },
    };
    const draft = {
      ...createFlowStateForEditingPublishedRule(kept),
      title: "Fern Street Farm",
    };
    vi.mocked(loadServerDraft).mockResolvedValue({ ok: true, draft });
    openPage();
    await waitFor(() => expect(save()).toBeEnabled());
    expect(stored().title).toBe("Fern Street Farm");
    expect(warning()).toBeNull();
  });

  it("says nothing about a draft from before the version was kept", async () => {
    const { editingRuleVersion: _version, ...oldDraft } = EDIT;
    vi.mocked(loadServerDraft).mockResolvedValue({ ok: true, draft: oldDraft });
    vi.mocked(loadPublishedRuleDetail).mockResolvedValue(newer);
    openPage();
    await waitFor(() => expect(save()).toBeEnabled());
    expect(warning()).toBeNull();
  });

  it("compares such a draft from then on with the Rule it was opened over", async () => {
    const { editingRuleVersion: _version, ...oldDraft } = EDIT;
    writeLastPublishedRule(RULE);
    localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(oldDraft));
    vi.mocked(loadServerDraft).mockResolvedValue({ ok: true, draft: oldDraft });
    openPage();
    await waitFor(() => expect(save()).toBeEnabled());
    await waitFor(() =>
      expect(stored().editingRuleVersion).toBe(EDIT.editingRuleVersion),
    );
    vi.mocked(loadPublishedRuleDetail).mockResolvedValue(newer);
    await userEvent.click(save());
    await waitFor(() => expect(warning()).toBeVisible());
    expect(updatePublishedRule).not.toHaveBeenCalled();
  });

  it("says nothing about the person's own save while the check was on its way", async () => {
    writeLastPublishedRule(RULE);
    localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(EDIT));
    let answer: (_loaded: Loaded) => void = () => {};
    vi.mocked(loadPublishedRuleDetail).mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );
    openPage();
    await waitFor(() => expect(loadPublishedRuleDetail).toHaveBeenCalled());
    const saved = { ...RULE, title: "Fern Street Farm" };
    writeLastPublishedRule(saved);
    await act(async () => answer(answersWith(RULE.title)));
    expect(warning()).toBeNull();
    expect(readLastPublishedRule()?.title).toBe("Fern Street Farm");
  });
});
