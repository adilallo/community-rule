import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import { InviteRulePreview } from "../../app/(app)/create/components/InviteRulePreview";
import { useCommunityLogoUpload } from "../../app/(app)/create/context/CommunityLogoUploadContext";
import { useCreateFlow } from "../../app/(app)/create/context/CreateFlowContext";
import { FinalReviewScreen } from "../../app/(app)/create/screens/review/FinalReviewScreen";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { CREATE_FLOW_ANONYMOUS_KEY } from "../../app/(app)/create/utils/anonymousDraftStorage";
import { updatePublishedRule } from "../../lib/create/api";
import { createFlowStateForEditingPublishedRule } from "../../lib/create/beginEditingPublishedRule";
import {
  readLastPublishedRule,
  writeLastPublishedRule,
} from "../../lib/create/lastPublishedRule";
import {
  PREVIEW_SURFACE_TINTS,
  dominantColorFromImageUrl,
} from "../../lib/create/previewSurfaceColor";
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

vi.mock("next/navigation", () => ({
  useRouter: () => nav.router,
  usePathname: () => nav.pathname,
  useSearchParams: () => new URLSearchParams(nav.search),
}));

vi.mock("../../lib/create/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/create/api")>()),
  fetchAuthSession: vi.fn(async () => ({ user: null })),
  fetchRuleStakeholders: vi.fn(async () => []),
  loadPublishedRuleDetail: vi.fn(async () => ({
    ok: true,
    detail: { viewerIsOwner: true, rule: readLastPublishedRule() },
  })),
  updatePublishedRule: vi.fn(async () => ({ ok: true })),
}));

vi.mock("../../lib/create/previewSurfaceColor", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("../../lib/create/previewSurfaceColor")
  >()),
  dominantColorFromImageUrl: vi.fn(),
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
  uploadCreateFlowFile: vi.fn(async () => ({ url: "/api/uploads/new-logo" })),
}));

const TEAL = "hsl(174, 97%, 89%)";
const LIME = "hsl(72, 92%, 89%)";
const OLD_PHOTO = "hsl(340, 48%, 82%)";
const PHOTO = "hsl(20, 48%, 82%)";

const LOGO = { communityAvatarUrl: "/api/uploads/logo" };

const PAGES = [
  [
    "Edit your Rule",
    ["edit-rule", ""],
    <FinalReviewScreen key="edit" variant="editPublished" />,
  ],
  [
    "Invite your members",
    ["confirm-stakeholders", "manageStakeholders=1"],
    <InviteRulePreview key="invite" />,
  ],
] as const;
const [[, EDIT_PLACE, editScreen]] = PAGES;

function openRule(look: Record<string, string>) {
  const rule = {
    id: "rule-1",
    title: "Juniper Street Food Share",
    summary: "We share what we have.",
    document: {
      coreValues: [
        { chipId: "ecology", label: "Ecology", meaning: "", signals: "" },
      ],
      ...look,
    },
  };
  writeLastPublishedRule(rule);
  localStorage.setItem(
    CREATE_FLOW_ANONYMOUS_KEY,
    JSON.stringify(createFlowStateForEditingPublishedRule(rule)),
  );
}

function Probe() {
  const { updateState } = useCreateFlow();
  const { start, remove } = useCommunityLogoUpload();
  return (
    <>
      <button
        type="button"
        onClick={() => updateState({ title: "Juniper Street Kitchen" })}
      >
        fix a word
      </button>
      <button
        type="button"
        onClick={() =>
          start(new File(["logo"], "bird.png", { type: "image/png" }))
        }
      >
        pick a logo
      </button>
      <button type="button" onClick={remove}>
        remove the logo
      </button>
    </>
  );
}

async function openPage(
  [step, search]: readonly [string, string],
  screenOfStep: ReactNode,
) {
  nav.pathname = `/create/${step}`;
  nav.search = search;
  const view = renderWithProviders(
    <CreateFlowLayoutClient>
      <Probe />
      {screenOfStep}
    </CreateFlowLayoutClient>,
  );
  await act(async () => {});
  // Later than the Rule is read: a color found before that is overwritten.
  await act(async () => photoLoads());
  return view;
}

let photoLoads = () => {};
function photoGives(color: string) {
  vi.mocked(dominantColorFromImageUrl).mockImplementation(
    () =>
      new Promise((resolve) => {
        photoLoads = () => resolve(color);
      }),
  );
}

const press = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

const stored = (): CreateFlowState =>
  JSON.parse(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}");

/** The filled card around the community's name. */
const card = () =>
  [...document.querySelectorAll<HTMLElement>("[style]")].find(
    ({ style }) =>
      style.getPropertyValue("--rule-surface") || style.backgroundColor,
  );

function expectCard(color: string) {
  const { style } = card() ?? {};
  const probe = document.createElement("div");
  probe.style.backgroundColor = color;
  expect([color, probe.style.backgroundColor]).toContain(
    style?.getPropertyValue("--rule-surface") || style?.backgroundColor,
  );
}

async function expectSaved(color: string) {
  await press("Save changes");
  await waitFor(() => expect(updatePublishedRule).toHaveBeenCalled());
  const [sent] = vi.mocked(updatePublishedRule).mock.calls;
  expect(JSON.stringify(sent)).toContain(`"surfaceColor":"${color}"`);
}

describe("the color of a finished Rule that is open for changes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    photoLoads = () => {};
    localStorage.clear();
    sessionStorage.clear();
    photoGives(PHOTO);
    URL.createObjectURL = vi.fn(() => "blob:logo");
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(forgetStoredDraft);

  const looks = [
    ["a logo and a tint", { ...LOGO, surfaceColor: LIME }, LIME],
    ["a logo and no color", LOGO, TEAL],
    [
      "a logo that gives another color now",
      { ...LOGO, surfaceColor: OLD_PHOTO },
      OLD_PHOTO,
    ],
    ["a photo's color and no logo", { surfaceColor: OLD_PHOTO }, OLD_PHOTO],
  ] as const;

  describe.each(looks)("%s", (_look, look, color) => {
    it.each(PAGES)(
      "%s shows and keeps it, also after a reload",
      async (_page, place, screenOfStep) => {
        openRule(look);
        const { unmount } = await openPage(place, screenOfStep);
        expectCard(color);
        await press("fix a word");
        expect(stored()).toMatchObject({
          title: "Juniper Street Kitchen",
          previewSurfaceColor: color,
        });
        unmount();
        await openPage(place, screenOfStep);
        expectCard(color);
        expect(stored().previewSurfaceColor).toBe(color);
      },
    );

    it("Save changes sends it", async () => {
      openRule(look);
      await openPage(EDIT_PLACE, editScreen);
      await press("fix a word");
      await expectSaved(color);
    });
  });

  it("a new logo gives a new one, which stays", async () => {
    openRule({ ...LOGO, surfaceColor: LIME });
    const { unmount } = await openPage(EDIT_PLACE, editScreen);
    await press("pick a logo");
    await waitFor(() =>
      expect(dominantColorFromImageUrl).toHaveBeenCalledWith(
        expect.stringContaining("new-logo"),
      ),
    );
    await act(async () => photoLoads());
    expect(stored()).toMatchObject({
      communityAvatarUrl: "/api/uploads/new-logo",
      previewSurfaceColor: PHOTO,
    });
    unmount();
    photoGives(OLD_PHOTO);
    await openPage(EDIT_PLACE, editScreen);
    expectCard(PHOTO);
    await expectSaved(PHOTO);
  });

  it("without its logo it gets one of the eight tints", async () => {
    openRule({ ...LOGO, surfaceColor: OLD_PHOTO });
    const { unmount } = await openPage(
      ["community-upload", "reviewReturn=edit-rule"],
      null,
    );
    await press("remove the logo");
    expect(stored()).not.toHaveProperty("previewSurfaceColor");
    unmount();
    await openPage(EDIT_PLACE, editScreen);
    expect(stored()).not.toHaveProperty("communityAvatarUrl");
    expect(PREVIEW_SURFACE_TINTS).toContain(stored().previewSurfaceColor);
  });
});
