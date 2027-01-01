import { type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import { InviteRulePreview } from "../../app/(app)/create/components/InviteRulePreview";
import { useCommunityLogoUpload } from "../../app/(app)/create/context/CommunityLogoUploadContext";
import { useCreateFlow } from "../../app/(app)/create/context/CreateFlowContext";
import { FinalReviewScreen } from "../../app/(app)/create/screens/review/FinalReviewScreen";
import type { CreateFlowState } from "../../app/(app)/create/types";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  CREATE_FLOW_ANONYMOUS_REV_KEY,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import {
  CORE_VALUE_DETAILS_STORAGE_KEY,
  writeCoreValueDetailsToLocalStorage,
} from "../../app/(app)/create/utils/coreValueDetailsLocalStorage";
import {
  fetchAuthSession,
  loadPublishedRuleDetail,
  loadServerDraft,
  updatePublishedRule,
} from "../../lib/create/api";
import { createFlowStateForEditingPublishedRule } from "../../lib/create/beginEditingPublishedRule";
import { draftCopyNow, draftStorage } from "../../lib/create/draftAccount";
import { writeLastPublishedRule } from "../../lib/create/lastPublishedRule";
import { dominantColorFromImageUrl } from "../../lib/create/previewSurfaceColor";
import {
  act,
  forgetStoredDraft,
  renderWithProviders,
  screen,
  waitFor,
} from "../utils/test-utils";

const nav = vi.hoisted(() => ({
  pathname: "",
  search: "",
  router: {
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  },
}));
const readStagedLogo = vi.hoisted(() => vi.fn());
const uploadLogo = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  useRouter: () => nav.router,
  usePathname: () => nav.pathname,
  useSearchParams: () => new URLSearchParams(nav.search),
}));

vi.mock("../../lib/create/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/create/api")>()),
  fetchAuthSession: vi.fn(),
  fetchRuleStakeholders: vi.fn(async () => []),
  loadPublishedRuleDetail: vi.fn(),
  loadServerDraft: vi.fn(),
  updatePublishedRule: vi.fn(),
}));

vi.mock("../../lib/create/previewSurfaceColor", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("../../lib/create/previewSurfaceColor")
  >()),
  dominantColorFromImageUrl: vi.fn(),
}));

vi.mock("../../lib/create/pendingCommunityAvatarUpload", () => ({
  readPendingCommunityAvatarFile: readStagedLogo,
  clearPendingCommunityAvatarFile: vi.fn(async () => {}),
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

vi.mock("../../lib/create/uploadToServer", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/create/uploadToServer")>()),
  uploadCreateFlowFile: uploadLogo,
}));

const RULE = {
  id: "rule-1",
  title: "Juniper Street Food Share",
  summary: "We share what we have.",
  document: {
    coreValues: [
      { chipId: "ecology", label: "Ecology", meaning: "", signals: "" },
    ],
  },
};
const EDIT = createFlowStateForEditingPublishedRule(RULE);
const DRAFT: CreateFlowState = {
  title: "River Repair Club",
  communityContext: "We mend bikes.",
  currentStep: "review",
};
const WITH_LOGO: CreateFlowState = {
  ...DRAFT,
  communityAvatarUrl: "/api/uploads/logo",
  communityAvatarFileName: "logo.png",
};
const TEAL = "hsl(174, 97%, 89%)";
const PHOTO = "hsl(20, 48%, 82%)";
const PHOTO_IN_OTHER_TAB = "hsl(340, 48%, 82%)";
const LOGO_FILE = new File(["logo"], "bird.png", { type: "image/png" });

const DRAFT_KEYS: string[] = [
  CREATE_FLOW_ANONYMOUS_KEY,
  CREATE_FLOW_ANONYMOUS_REV_KEY,
  CORE_VALUE_DETAILS_STORAGE_KEY,
];
const FINAL_REVIEW = ["final-review", ""] as const;
const INVITE = ["confirm-stakeholders", ""] as const;
const FINISHED_RULE_INVITE = [
  "confirm-stakeholders",
  "manageStakeholders=1",
] as const;

function goTo([step, search]: readonly [string, string]) {
  nav.pathname = `/create/${step}`;
  nav.search = search;
}

function Probe({ change }: { change: Partial<CreateFlowState> }) {
  const { state, updateState } = useCreateFlow();
  const { start } = useCommunityLogoUpload();
  return (
    <>
      <output>{JSON.stringify(state)}</output>
      <button type="button" onClick={() => updateState(change)}>
        change
      </button>
      <button type="button" onClick={() => start(LOGO_FILE)}>
        pick a logo
      </button>
    </>
  );
}

async function openPage(
  change: Partial<CreateFlowState> = {},
  screenOfStep: ReactNode = null,
) {
  const page = () => (
    <CreateFlowLayoutClient>
      <Probe change={change} />
      {screenOfStep}
    </CreateFlowLayoutClient>
  );
  const view = renderWithProviders(page());
  await act(async () => {});
  return {
    ...view,
    /** The page after a navigation inside the site. */
    show: async () => {
      view.rerender(page());
      await act(async () => {});
    },
  };
}

const onScreen = (): CreateFlowState =>
  JSON.parse(document.querySelector("output")?.textContent ?? "{}");
const stored = (): CreateFlowState =>
  JSON.parse(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}");
/** Newer than any draft this tab has seen, as each write on the site is. */
let rev = Date.now();
function store(draft: CreateFlowState) {
  rev += 60_000;
  localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(draft));
  localStorage.setItem(CREATE_FLOW_ANONYMOUS_REV_KEY, String(rev));
}

/** The browser sends one event for each key to every tab but the one that wrote. */
async function hearOf(...keys: string[]) {
  for (const key of keys) {
    await act(async () => {
      window.dispatchEvent(new StorageEvent("storage", { key }));
    });
  }
}

/** Counts from here on what this tab writes to or takes out of the draft. */
function countWrites() {
  const writes: string[] = [];
  const { setItem, removeItem } = Storage.prototype;
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (
    this: Storage,
    key: string,
    value: string,
  ) {
    if (DRAFT_KEYS.includes(key)) writes.push(`${key} ${value}`);
    return setItem.call(this, key, value);
  });
  vi.spyOn(Storage.prototype, "removeItem").mockImplementation(function (
    this: Storage,
    key: string,
  ) {
    if (DRAFT_KEYS.includes(key)) writes.push(`${key} removed`);
    return removeItem.call(this, key);
  });
  return writes;
}

/** What this tab writes when another tab stores `draft`. */
async function writesAfterOtherTabStores(draft: CreateFlowState) {
  store(draft);
  const writes = countWrites();
  await hearOf(...DRAFT_KEYS);
  await act(async () => {
    await new Promise((resolve) => {
      setTimeout(resolve, 20);
    });
  });
  return writes;
}

const press = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

/** The filled card around the community's name. */
const cardColor = () =>
  [...document.querySelectorAll<HTMLElement>("[style]")]
    .map(
      ({ style }) =>
        style.getPropertyValue("--rule-surface") || style.backgroundColor,
    )
    .find(Boolean);

describe("one draft open in two tabs", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    readStagedLogo.mockResolvedValue(null);
    vi.mocked(dominantColorFromImageUrl).mockResolvedValue(PHOTO);
    vi.mocked(fetchAuthSession).mockResolvedValue({ user: null });
    vi.mocked(loadPublishedRuleDetail).mockResolvedValue({
      ok: true,
      detail: { viewerIsOwner: true, rule: RULE },
    });
    vi.mocked(loadServerDraft).mockResolvedValue({ ok: true, draft: null });
    vi.mocked(updatePublishedRule).mockResolvedValue({ ok: true });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    forgetStoredDraft();
  });

  describe("on different steps", () => {
    it.each([
      ["core-values", ""],
      ["informational", ""],
      INVITE,
      FINAL_REVIEW,
      ["community-context", "reviewReturn=review"],
      ["review-template/consensus", "fromFlow=1"],
      ["read", "reviewReturn=final-review"],
      ["completed", ""],
      FINISHED_RULE_INVITE,
    ] as const)(
      "%s?%s does not answer the other tab's step",
      async (...place) => {
        goTo(place);
        store({ ...DRAFT, currentStep: "core-values" });
        await openPage();
        const heard = {
          ...DRAFT,
          currentStep: "decision-approaches",
          templateReviewEntryFromCreateFlow: true,
        } as const;
        expect(await writesAfterOtherTabStores(heard)).toEqual([]);
        expect(stored()).toEqual(heard);
        expect(onScreen().title).toBe(DRAFT.title);
      },
    );

    it("typed words arrive, and this page keeps its own step", async () => {
      goTo(["core-values", ""]);
      store(DRAFT);
      await openPage();
      await writesAfterOtherTabStores({ ...DRAFT, title: "River Repair" });
      expect(onScreen()).toMatchObject({
        title: "River Repair",
        currentStep: "core-values",
      });
    });

    it.each([
      ["revision", { serverDraftRevision: "two" }],
      ["color", { previewSurfaceColor: TEAL }],
    ])("a new %s is stored without this page's step", async (_name, change) => {
      goTo(["core-values", ""]);
      store(DRAFT);
      await openPage(change);
      await writesAfterOtherTabStores(DRAFT);
      await press("change");
      await press("change");
      expect(stored().currentStep).toBe("review");
    });

    it("a changed answer stores the step it was changed on", async () => {
      goTo(["core-values", ""]);
      store(DRAFT);
      await openPage({ title: "River Repair" });
      await writesAfterOtherTabStores(DRAFT);
      await press("change");
      expect(stored()).toMatchObject({
        title: "River Repair",
        currentStep: "core-values",
      });
    });

    it("the tab that moved last says where the draft goes on", async () => {
      goTo(["core-values", ""]);
      store(DRAFT);
      const { show } = await openPage();
      expect(stored().currentStep).toBe("core-values");
      await writesAfterOtherTabStores(DRAFT);
      expect(stored().currentStep).toBe("review");
      goTo(["decision-approaches", ""]);
      await show();
      expect(stored().currentStep).toBe("decision-approaches");
      goTo(["core-values", ""]);
      await show();
      expect(stored().currentStep).toBe("core-values");
    });

    it.each([["completed", ""], FINISHED_RULE_INVITE] as const)(
      "%s?%s leaves the step of the draft it shows",
      async (...place) => {
        goTo(place);
        store(DRAFT);
        await openPage({ serverDraftRevision: "two" });
        expect(onScreen().title).toBe(DRAFT.title);
        await press("change");
        expect(stored()).toEqual({
          ...DRAFT,
          serverDraftRevision: "two",
          startCounted: true,
        });
      },
    );
  });

  it.each([
    ["edit-rule", ""],
    ["read", "reviewReturn=edit-rule"],
  ] as const)(
    "%s?%s keeps changes to a finished Rule when another draft is stored",
    async (...place) => {
      goTo(place);
      writeLastPublishedRule(RULE);
      const edit = { ...EDIT, title: "Juniper Street Kitchen" };
      store(edit);
      await openPage();
      expect(onScreen().title).toBe(edit.title);
      expect(await writesAfterOtherTabStores(DRAFT)).toEqual([]);
      expect(onScreen().title).toBe(edit.title);
      expect(stored()).toEqual(DRAFT);
    },
  );

  describe("words about the values", () => {
    const details = { ecology: { meaning: "We mend.", signals: "" } };

    it("are not written back", async () => {
      goTo(["core-values", ""]);
      store(DRAFT);
      await openPage();
      writeCoreValueDetailsToLocalStorage(details);
      expect(
        await writesAfterOtherTabStores({
          ...DRAFT,
          coreValueDetailsByChipId: details,
        }),
      ).toEqual([]);
      expect(onScreen().coreValueDetailsByChipId).toEqual(details);
    });

    it("are stored when they change here afterwards", async () => {
      const changed = { ecology: { meaning: "We mend all.", signals: "" } };
      goTo(["core-values", ""]);
      store(DRAFT);
      await openPage({ coreValueDetailsByChipId: changed });
      writeCoreValueDetailsToLocalStorage(details);
      await writesAfterOtherTabStores(DRAFT);
      await press("change");
      expect(
        JSON.parse(localStorage.getItem(CORE_VALUE_DETAILS_STORAGE_KEY) ?? ""),
      ).toEqual(changed);
    });

    it("are written only when they differ from the stored ones", () => {
      const writes = countWrites();
      writeCoreValueDetailsToLocalStorage({});
      expect(writes).toEqual([]);
      writeCoreValueDetailsToLocalStorage(details);
      writeCoreValueDetailsToLocalStorage(details);
      expect(writes).toHaveLength(1);
      writeCoreValueDetailsToLocalStorage(undefined);
      writeCoreValueDetailsToLocalStorage(undefined);
      expect(writes).toHaveLength(2);
    });
  });

  describe("the card's color", () => {
    const pages = [
      ["Final review", FINAL_REVIEW, <FinalReviewScreen key="review" />],
      ["Invite your members", INVITE, <InviteRulePreview key="invite" />],
    ] as const;

    it.each(pages)(
      "%s gives a draft without one a color that stays after a reload",
      async (_name, place, screenOfStep) => {
        goTo(place);
        store(DRAFT);
        const { unmount } = await openPage({}, screenOfStep);
        const color = stored().previewSurfaceColor;
        expect(color).toMatch(/^hsl/);
        expect(cardColor()).toBeTruthy();
        unmount();
        const writes = countWrites();
        await openPage({}, screenOfStep);
        expect(onScreen().previewSurfaceColor).toBe(color);
        expect(writes).toEqual([]);
      },
    );

    it.each(pages)(
      "%s shows a color for a draft of the other tab, but does not store it",
      async (_name, place, screenOfStep) => {
        goTo(place);
        store({ ...DRAFT, previewSurfaceColor: TEAL });
        await openPage({}, screenOfStep);
        expect(await writesAfterOtherTabStores(DRAFT)).toEqual([]);
        expect(cardColor()).toBeTruthy();
      },
    );

    it.each(pages)(
      "%s takes the photo's color of the other tab and does not put its own back",
      async (_name, place, screenOfStep) => {
        goTo(place);
        store(WITH_LOGO);
        await openPage({}, screenOfStep);
        await waitFor(() => expect(stored().previewSurfaceColor).toBe(PHOTO));
        expect(
          await writesAfterOtherTabStores({
            ...WITH_LOGO,
            previewSurfaceColor: PHOTO_IN_OTHER_TAB,
          }),
        ).toEqual([]);
        expect(onScreen().previewSurfaceColor).toBe(PHOTO_IN_OTHER_TAB);
      },
    );

    it("a new photo in the other tab is not answered with its color", async () => {
      goTo(FINAL_REVIEW);
      store(WITH_LOGO);
      await openPage({}, <FinalReviewScreen />);
      await waitFor(() => expect(stored().previewSurfaceColor).toBe(PHOTO));
      vi.mocked(dominantColorFromImageUrl).mockResolvedValue(
        PHOTO_IN_OTHER_TAB,
      );
      const writes = await writesAfterOtherTabStores({
        ...WITH_LOGO,
        communityAvatarUrl: "/api/uploads/new-logo",
      });
      await waitFor(() =>
        expect(onScreen().previewSurfaceColor).toBe(PHOTO_IN_OTHER_TAB),
      );
      expect(writes).toEqual([]);
    });

    it.each([
      [
        "Edit your Rule",
        ["edit-rule", ""],
        <FinalReviewScreen key="edit" variant="editPublished" />,
      ],
      [
        "Invite your members",
        FINISHED_RULE_INVITE,
        <InviteRulePreview key="invite" />,
      ],
    ] as const)(
      "%s of a finished Rule opened by its address gives the draft none",
      async (_name, place, screenOfStep) => {
        goTo(place);
        writeLastPublishedRule(RULE);
        store(DRAFT);
        await openPage({}, screenOfStep);
        expect(stored()).toEqual(DRAFT);
      },
    );

    it("Save changes beside the other draft gives that draft none", async () => {
      goTo(["edit-rule", ""]);
      writeLastPublishedRule(RULE);
      store({ ...EDIT, title: "Juniper Street Kitchen" });
      await openPage({}, <FinalReviewScreen variant="editPublished" />);
      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: "Save changes" }),
        ).toBeEnabled(),
      );
      await writesAfterOtherTabStores(DRAFT);
      await press("Save changes");
      await waitFor(() => expect(updatePublishedRule).toHaveBeenCalled());
      await act(async () => {});
      expect(stored()).toEqual(DRAFT);
    });
  });

  describe("when the other tab ends the draft", () => {
    async function otherTabEnds(...keys: string[]) {
      keys.forEach((key) => draftStorage.removeItem(key));
      await hearOf(...keys.map((key) => key + draftCopyNow()));
    }

    it("a small change stores nothing, also before the last key is gone", async () => {
      goTo(["core-values", ""]);
      store(DRAFT);
      await openPage({ previewSurfaceColor: TEAL });
      localStorage.removeItem(CREATE_FLOW_ANONYMOUS_KEY);
      await press("change");
      expect(stored()).toEqual({});
    });

    describe("a logo", () => {
      let finishUpload = (_logo: { url: string }) => {};
      beforeEach(() => {
        goTo(["community-upload", ""]);
        store(DRAFT);
        URL.createObjectURL = vi.fn(() => "blob:logo");
        URL.revokeObjectURL = vi.fn();
        uploadLogo.mockImplementation(
          () =>
            new Promise((resolve) => {
              finishUpload = resolve;
            }),
        );
      });
      const uploadEnds = () =>
        act(async () => finishUpload({ url: "/api/uploads/bird" }));

      it("that is still on its way does not bring it back", async () => {
        await openPage();
        await press("pick a logo");
        await waitFor(() => expect(uploadLogo).toHaveBeenCalled());
        await otherTabEnds(
          CREATE_FLOW_ANONYMOUS_KEY,
          CREATE_FLOW_ANONYMOUS_REV_KEY,
        );
        await uploadEnds();
        expect(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toBeNull();
      });

      it("picked afterwards is stored, as any changed answer", async () => {
        await openPage();
        await otherTabEnds(
          CREATE_FLOW_ANONYMOUS_KEY,
          CREATE_FLOW_ANONYMOUS_REV_KEY,
        );
        await press("pick a logo");
        await waitFor(() => expect(uploadLogo).toHaveBeenCalled());
        await uploadEnds();
        await waitFor(() =>
          expect(stored().communityAvatarUrl).toBe("/api/uploads/bird"),
        );
      });

      it("kept from before a login does not bring it back", async () => {
        vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "true");
        vi.mocked(fetchAuthSession).mockResolvedValue({
          user: { id: "u1", email: "maya@example.org" },
        });
        readStagedLogo.mockResolvedValue(LOGO_FILE);
        await openPage();
        await waitFor(() => expect(uploadLogo).toHaveBeenCalled());
        expect(draftStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).not.toBeNull();
        await otherTabEnds(
          CREATE_FLOW_ANONYMOUS_KEY,
          CREATE_FLOW_ANONYMOUS_REV_KEY,
        );
        await uploadEnds();
        expect(draftStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toBeNull();
      });
    });
  });
});
