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
import { writeLastPublishedRule } from "../../lib/create/lastPublishedRule";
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
const { draftSaveBannerTitle: notSaved, draftSaveBannerDescription } =
  messages.create.topNav;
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
const EDIT: CreateFlowState = {
  ...createFlowStateForEditingPublishedRule(RULE),
  title: "Fern Street Farm",
  serverDraftRevision: "2026-12-20T10:00:00.000Z",
};

type Loaded = Awaited<ReturnType<typeof loadPublishedRuleDetail>>;
const answersWith = (change: Partial<typeof RULE> = {}) =>
  ({
    ok: true,
    detail: { viewerIsOwner: true, rule: { ...RULE, ...change } },
  }) as unknown as Loaded;
const NEWER = answersWith({ summary: "We grow food and flowers." });
const NEWEST = answersWith({ summary: "We grow flowers." });
const GONE: Loaded = { ok: false, reason: "notFound" };
const FAULT: Loaded = { ok: false, reason: "failed" };

const stored = (): CreateFlowState =>
  JSON.parse(draftStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}");
const button = (name: string) => screen.findByRole("button", { name });
const press = async (name: string) => userEvent.click(await button(name));

/** The next question about the Rule stays open until the returned call. */
function holdNextAnswer(): (_loaded: Loaded) => Promise<void> {
  let answer: (_loaded: Loaded) => void = () => {};
  vi.mocked(loadPublishedRuleDetail).mockReturnValueOnce(
    new Promise((resolve) => {
      answer = resolve;
    }),
  );
  return (loaded) => act(async () => answer(loaded));
}

function openStep(path: string, draft: CreateFlowState = EDIT) {
  nav.path = path;
  writeLastPublishedRule(RULE);
  localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(draft));
  const page = () => (
    <CreateFlowLayoutClient>
      <div>step</div>
    </CreateFlowLayoutClient>
  );
  const { rerender } = render(page());
  return (next: string) => {
    nav.path = next;
    rerender(page());
  };
}

function expectNothingSentOrLost() {
  expect(updatePublishedRule).not.toHaveBeenCalled();
  expect(publishRule).not.toHaveBeenCalled();
  expect(deleteServerDraft).not.toHaveBeenCalled();
  expect(router.push).not.toHaveBeenCalled();
  expect(router.replace).not.toHaveBeenCalled();
  expect(stored()).toMatchObject({
    title: "Fern Street Farm",
    editingPublishedRuleId: "rule-1",
  });
}

async function expectSaved() {
  // Edit your Rule goes on with `replace`: its entry for Back must not stay.
  await waitFor(() =>
    expect([
      ...router.push.mock.calls,
      ...router.replace.mock.calls,
    ]).toHaveLength(1),
  );
  expect(vi.mocked(updatePublishedRule).mock.calls).toEqual([
    ["rule-1", expect.objectContaining({ title: "Fern Street Farm" })],
  ]);
  expect(deleteServerDraft).toHaveBeenCalledTimes(1);
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  resetAnonymousDraftWriteTracking();
  vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "true");
  router.push.mockReset();
  router.replace.mockReset();
  vi.mocked(fetchAuthSession)
    .mockReset()
    .mockResolvedValue({ user: { id: "u1", email: "ada@example.org" } });
  vi.mocked(loadServerDraft)
    .mockReset()
    .mockResolvedValue({ ok: true, draft: EDIT });
  vi.mocked(loadPublishedRuleDetail)
    .mockReset()
    .mockResolvedValue(answersWith());
  vi.mocked(publishRule).mockReset();
  vi.mocked(updatePublishedRule).mockReset().mockResolvedValue({ ok: true });
  vi.mocked(deleteServerDraft).mockReset().mockResolvedValue(true);
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  localStorage.clear();
  sessionStorage.clear();
});

describe.each([
  {
    what: "Save and exit on the last step",
    path: "/create/final-review",
    name: "Save and exit",
    asksOnOpening: true,
  },
  {
    what: "Save and exit on a step with agreements",
    path: "/create/membership-methods",
    name: "Save and exit",
    asksOnOpening: false,
  },
  {
    what: "Save changes",
    path: "/create/edit-rule",
    name: "Save changes",
    asksOnOpening: true,
  },
  {
    what: "Finish without inviting",
    path: "/create/confirm-stakeholders",
    name: "Finish without inviting",
    asksOnOpening: false,
  },
])("$what", ({ path, name, asksOnOpening }) => {
  const openAndCheck = async (draft?: CreateFlowState) => {
    openStep(path, draft);
    const control = await button(name);
    if (asksOnOpening) {
      await waitFor(() =>
        expect(loadPublishedRuleDetail).toHaveBeenCalledTimes(1),
      );
    }
    await waitFor(() => expect(control).toBeEnabled());
    expect(loadPublishedRuleDetail).toHaveBeenCalledTimes(
      asksOnOpening ? 1 : 0,
    );
  };

  it("sends nothing until the server has said what the Rule is now", async () => {
    await openAndCheck();
    const answer = holdNextAnswer();
    await press(name);
    await waitFor(() =>
      expect(loadPublishedRuleDetail).toHaveBeenCalledTimes(
        asksOnOpening ? 2 : 1,
      ),
    );
    expectNothingSentOrLost();
    await answer(answersWith());
    await expectSaved();
  });

  it("offers Try again when that fails, and then needs another press", async () => {
    await openAndCheck();
    vi.mocked(loadPublishedRuleDetail).mockResolvedValueOnce(FAULT);
    await press(name);
    expect(await screen.findByText(notSaved)).toBeVisible();
    expect(screen.getByText(draftSaveBannerDescription)).toBeVisible();
    expect(screen.queryByText(copy.ruleNotLoadedTitle)).toBeNull();
    expectNothingSentOrLost();

    await press(copy.loadFailedRetry);
    await waitFor(() => expect(screen.queryByText(notSaved)).toBeNull());
    expectNothingSentOrLost();
    await waitFor(async () => expect(await button(name)).toBeEnabled());
    await press(name);
    await expectSaved();
  });

  it("says the same when Try again fails too", async () => {
    await openAndCheck();
    vi.mocked(loadPublishedRuleDetail).mockResolvedValueOnce(FAULT);
    await press(name);
    expect(await screen.findByText(notSaved)).toBeVisible();

    const answer = holdNextAnswer();
    await press(copy.loadFailedRetry);
    await waitFor(() => expect(screen.queryByText(notSaved)).toBeNull());
    await answer(FAULT);
    expect(await screen.findByText(notSaved)).toBeVisible();
    expect(screen.queryByText(copy.ruleNotLoadedTitle)).toBeNull();
    expectNothingSentOrLost();
  });

  it("warns about a newer Rule first, and saves on the next press", async () => {
    await openAndCheck();
    vi.mocked(loadPublishedRuleDetail).mockResolvedValue(NEWER);
    await press(name);
    expect(await screen.findByText(copy.ruleNewerTitle)).toBeVisible();
    expectNothingSentOrLost();
    await waitFor(async () => expect(await button(name)).toBeEnabled());
    await press(name);
    await expectSaved();
  });

  it("warns again when the Rule changed once more since the warning", async () => {
    await openAndCheck();
    vi.mocked(loadPublishedRuleDetail).mockResolvedValue(NEWER);
    await press(name);
    expect(await screen.findByText(copy.ruleNewerTitle)).toBeVisible();
    vi.mocked(loadPublishedRuleDetail).mockResolvedValue(NEWEST);
    const asked = vi.mocked(loadPublishedRuleDetail).mock.calls.length;
    await waitFor(async () => expect(await button(name)).toBeEnabled());
    await press(name);
    await waitFor(() =>
      expect(loadPublishedRuleDetail).toHaveBeenCalledTimes(asked + 1),
    );
    expect(await screen.findByText(copy.ruleNewerTitle)).toBeVisible();
    expectNothingSentOrLost();
    await waitFor(async () => expect(await button(name)).toBeEnabled());
    await press(name);
    await expectSaved();
  });

  it("says that the Rule is closed, however often it is pressed", async () => {
    await openAndCheck();
    vi.mocked(loadPublishedRuleDetail).mockResolvedValue(GONE);
    await press(name);
    expect(await screen.findByText(copy.ruleClosedTitle)).toBeVisible();
    const control = await button(name);
    if (!control.hasAttribute("disabled")) await userEvent.click(control);
    expect(await screen.findByText(copy.ruleClosedTitle)).toBeVisible();
    expectNothingSentOrLost();
  });

  it("asks someone to log in whose login ended meanwhile", async () => {
    await openAndCheck();
    vi.mocked(loadPublishedRuleDetail).mockResolvedValue(GONE);
    vi.mocked(fetchAuthSession).mockResolvedValue({ user: null });
    await press(name);
    expect(await screen.findByRole("dialog")).toBeVisible();
    expectNothingSentOrLost();
  });

  it("saves an older draft, which does not know what it was started from", async () => {
    const { editingRuleVersion: _version, ...olderDraft } = EDIT;
    vi.mocked(loadServerDraft).mockResolvedValue({
      ok: true,
      draft: olderDraft,
    });
    vi.mocked(loadPublishedRuleDetail).mockResolvedValue(NEWER);
    await openAndCheck(olderDraft);
    await press(name);
    await expectSaved();
    expect(screen.queryByText(copy.ruleNewerTitle)).toBeNull();
  });
});

it("says that the Rule did not load when the last step opens again after a stopped save", async () => {
  const goTo = openStep("/create/final-review");
  await waitFor(() => expect(loadPublishedRuleDetail).toHaveBeenCalled());
  await act(async () => {});
  vi.mocked(loadPublishedRuleDetail).mockResolvedValue(FAULT);
  await press("Save and exit");
  expect(await screen.findByText(notSaved)).toBeVisible();
  await press(copy.loadFailedRetry);
  expect(await screen.findByText(notSaved)).toBeVisible();

  goTo("/create/membership-methods");
  await waitFor(() => expect(screen.queryByText(notSaved)).toBeNull());
  goTo("/create/final-review");
  expect(await screen.findByText(copy.ruleNotLoadedTitle)).toBeVisible();
  expect(screen.queryByText(notSaved)).toBeNull();
});

describe("Save and exit pressed on the last step before the first answer", () => {
  const openAndPress = async () => {
    const answer = holdNextAnswer();
    openStep("/create/final-review");
    await waitFor(() => expect(loadPublishedRuleDetail).toHaveBeenCalled());
    await press("Save and exit");
    expectNothingSentOrLost();
    return answer;
  };

  it("goes on once the Rule turned out unchanged", async () => {
    const answer = await openAndPress();
    await answer(answersWith());
    await expectSaved();
  });

  it.each([
    ["failed", FAULT, copy.ruleNotLoadedTitle],
    ["found the Rule closed", GONE, copy.ruleClosedTitle],
    ["found a newer Rule", NEWER, copy.ruleNewerTitle],
  ])(
    "does not go on by itself when the check %s",
    async (_name, loaded, title) => {
      const answer = await openAndPress();
      vi.mocked(loadPublishedRuleDetail).mockResolvedValue(loaded);
      await answer(loaded);
      expect(await screen.findByText(title)).toBeVisible();
      await act(async () => {});
      expectNothingSentOrLost();
    },
  );

  it("goes on after a press on it made the failed check succeed", async () => {
    const answer = await openAndPress();
    await answer(FAULT);
    expect(await screen.findByText(copy.ruleNotLoadedTitle)).toBeVisible();
    expectNothingSentOrLost();
    await press("Save and exit");
    await expectSaved();
  });
});
