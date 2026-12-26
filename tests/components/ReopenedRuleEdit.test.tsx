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
  updatePublishedRule,
} from "../../lib/create/api";
import { createFlowStateForEditingPublishedRule } from "../../lib/create/beginEditingPublishedRule";
import {
  readLastPublishedRule,
  writeLastPublishedRule,
} from "../../lib/create/lastPublishedRule";
import messages from "../../messages/en/index";
import {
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
  JSON.parse(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}");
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
      expect(router.push).toHaveBeenCalledWith(
        "/create/completed?ruleId=rule-1",
      ),
    );
    expect(updatePublishedRule).toHaveBeenCalledWith(
      "rule-1",
      expect.objectContaining({ title: "Fern Street Farm" }),
    );
    expect(vi.mocked(deleteServerDraft).mock.calls).toEqual([[SAVED_AT]]);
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
});

describe("the tab the edit was started in", () => {
  beforeEach(() => {
    writeLastPublishedRule(RULE);
    localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(EDIT));
  });

  it("can save at once, also while the server does not answer", async () => {
    vi.mocked(loadPublishedRuleDetail).mockReturnValue(new Promise(() => {}));
    openPage();
    await waitFor(() => expect(save()).toBeEnabled());
    expect(stored().title).toBe("Fern Street Farm");
  });

  it("keeps the changes when the check fails", async () => {
    vi.mocked(loadPublishedRuleDetail).mockResolvedValue(FAULT);
    openPage();
    await waitFor(() => expect(loadPublishedRuleDetail).toHaveBeenCalled());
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
