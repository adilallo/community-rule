import { afterEach, beforeEach, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  resetAnonymousDraftWriteTracking,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import type { CreateFlowState } from "../../app/(app)/create/types";
import {
  fetchAuthSession,
  loadPublishedRuleDetail,
  loadServerDraft,
  updatePublishedRule,
} from "../../lib/create/api";
import { createFlowStateForEditingPublishedRule } from "../../lib/create/beginEditingPublishedRule";
import {
  writeLastPublishedRule,
  type StoredLastPublishedRule,
} from "../../lib/create/lastPublishedRule";
import { getReadablePublishedRule } from "../../lib/server/publishedRules";
import messages from "../../messages/en/index";
import {
  cleanup,
  renderWithProviders as render,
  screen,
  waitFor,
} from "../utils/test-utils";

const router = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  prefetch: vi.fn(),
  back: vi.fn(),
}));
const findUnique = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => "/create/edit-rule",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("../../lib/server/db", () => ({
  prisma: { publishedRule: { findUnique } },
}));
vi.mock("../../lib/server/env", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/server/env")>()),
  isDatabaseConfigured: () => true,
}));
vi.mock("../../lib/create/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/create/api")>()),
  fetchAuthSession: vi.fn(),
  loadPublishedRuleDetail: vi.fn(),
  loadServerDraft: vi.fn(),
  updatePublishedRule: vi.fn(),
}));

const OWNER = { id: "u1", email: "ada@example.org" };
const OLD_WORDS = "Tell Maya at the Sunday meeting.";
const RULE = {
  id: "rule-1",
  title: "Fern Street Garden",
  summary: "We grow food on a shared lot.",
  document: {
    coreValues: [
      { chipId: "care", label: "Care", meaning: "We check in.", signals: "" },
    ],
    howToSuggestChanges: OLD_WORDS,
  },
};
const ROW = {
  ...RULE,
  createdAt: new Date("2026-11-01T10:00:00.000Z"),
  updatedAt: new Date("2026-11-01T10:00:00.000Z"),
  userId: OWNER.id,
  claimTokenHash: null,
  visibility: "private",
  shareSlug: null,
  agreementRecordedAt: null,
  agreementDate: null,
  agreementHow: null,
  user: { email: OWNER.email },
  stakeholders: [],
};

/** What the server gives the Rule's owner. */
async function openedRule() {
  const answer = await getReadablePublishedRule({
    idOrSlug: RULE.id,
    user: {
      ...OWNER,
      createdAt: ROW.createdAt,
      updatedAt: ROW.updatedAt,
      sessionKind: "login",
    },
    viaShareSlug: false,
    requestPath: `/api/rules/${RULE.id}`,
  });
  return JSON.parse(JSON.stringify(answer)) as {
    rule: StoredLastPublishedRule;
    viewerIsOwner: boolean;
  };
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  resetAnonymousDraftWriteTracking();
  vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "true");
  router.push.mockReset();
  findUnique.mockReset().mockResolvedValue(ROW);
  vi.mocked(fetchAuthSession).mockReset().mockResolvedValue({ user: OWNER });
  vi.mocked(loadServerDraft)
    .mockReset()
    .mockResolvedValue({ ok: true, draft: null });
  vi.mocked(loadPublishedRuleDetail)
    .mockReset()
    .mockImplementation(
      async () =>
        ({ ok: true, detail: await openedRule() }) as unknown as Awaited<
          ReturnType<typeof loadPublishedRuleDetail>
        >,
    );
  vi.mocked(updatePublishedRule)
    .mockReset()
    .mockResolvedValue({ ok: true, agreementChanged: false });
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  localStorage.clear();
  sessionStorage.clear();
});

it.each([
  ["as the server gives it now", async () => (await openedRule()).rule],
  ["from a copy the tab kept with the old words", async () => RULE],
])(
  "gives no notice of a change when a Rule with old words on suggesting changes is opened %s and saved",
  async (_name, startedFrom) => {
    const kept = await startedFrom();
    const edit: CreateFlowState = {
      ...createFlowStateForEditingPublishedRule(kept),
      title: "Fern Street Farm",
    };
    writeLastPublishedRule(kept);
    localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(edit));
    render(
      <CreateFlowLayoutClient>
        <div>step</div>
      </CreateFlowLayoutClient>,
    );
    const save = screen.getByRole("button", { name: "Save changes" });
    await waitFor(() => expect(save).toBeEnabled());
    const notice = messages.create.draftHydration.ruleNewerTitle;
    expect(screen.queryByText(notice)).toBeNull();

    // A notice would stop this press.
    await userEvent.click(save);
    await waitFor(() => expect(updatePublishedRule).toHaveBeenCalledOnce());
    expect(screen.queryByText(notice)).toBeNull();
    const [id, sent] = vi.mocked(updatePublishedRule).mock.calls[0];
    expect(id).toBe(RULE.id);
    expect(sent.title).toBe("Fern Street Farm");
    expect(JSON.stringify(sent)).not.toContain(OLD_WORDS);
  },
);
