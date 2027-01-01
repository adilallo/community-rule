import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ReadRuleScreen } from "../../app/(app)/create/screens/review/ReadRuleScreen";
import type { CreateFlowState } from "../../app/(app)/create/types";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  writeAnonymousCreateFlowState,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
import { writeLastPublishedRule } from "../../lib/create/lastPublishedRule";
import {
  forgetStoredDraft,
  renderWithStoredDraft,
  screen,
  waitFor,
} from "../utils/test-utils";

const nav = vi.hoisted(() => ({ replace: vi.fn(), search: "" }));
const router = {
  push: vi.fn(),
  replace: nav.replace,
  back: vi.fn(),
  prefetch: vi.fn(),
};

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => "/create/read",
  useSearchParams: () => new URLSearchParams(nav.search),
}));

const DRAFT: CreateFlowState = {
  title: "Juniper Street Food Share",
  communityContext: "Neighbors who cook together twice a week.",
  selectedCoreValueIds: ["ecology"],
  coreValuesChipsSnapshot: [
    { id: "ecology", label: "Ecology", state: "selected" },
    { id: "art", label: "Art", state: "unselected" },
  ],
  coreValueDetailsByChipId: {
    ecology: { meaning: "We tend the soil.", signals: "Bare beds." },
  },
  selectedCommunicationMethodIds: ["signal"],
  communicationMethodDetailsById: {
    signal: {
      corePrinciple: "We talk in the open.",
      logisticsAdmin: "Post here.",
      codeOfConduct: "No pile-ons.",
    },
  },
};

async function open(draft: CreateFlowState, search = "") {
  nav.search = search;
  writeAnonymousCreateFlowState(draft);
  renderWithStoredDraft(<ReadRuleScreen />);
  return screen.findByRole("heading", { level: 1 });
}

const sectionNames = () =>
  screen
    .queryAllByRole("heading", { level: 2 })
    .map(({ textContent }) => textContent);

describe("the whole Rule, read from Review", () => {
  beforeEach(() => {
    nav.replace.mockClear();
    nav.search = "";
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    forgetStoredDraft();
    localStorage.clear();
    sessionStorage.clear();
  });

  it("shows the name, the description and the draft's own words", async () => {
    const name = await open(DRAFT);
    expect(name).toHaveTextContent("Juniper Street Food Share");
    for (const words of [
      DRAFT.communityContext!,
      "Ecology",
      "We tend the soil.",
      "Bare beds.",
      "Signal",
      "We talk in the open.",
      "Post here.",
      "No pile-ons.",
    ]) {
      expect(screen.getByText(words)).toBeInTheDocument();
    }
    expect(sectionNames()).toEqual(["Values", "Communication"]);
    expect(screen.queryByText("Art")).toBeNull();
  });

  it("has no buttons or boxes of a finished Rule", async () => {
    await open(DRAFT);
    expect(screen.queryByText(/^(Not yet a|A)greed/)).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    for (const name of [/^Share/, /^Export/, /^Edit/]) {
      expect(screen.queryByRole("button", { name })).toBeNull();
    }
  });

  it("puts nothing under the name without a description", async () => {
    const name = await open({ ...DRAFT, communityContext: " " });
    expect(name.nextElementSibling).toBeNull();
  });

  it.each<[string, Partial<CreateFlowState>]>([
    ["has only a summary", { communityContext: undefined }],
    ["holds other words in its summary", {}],
    ["was emptied beside a summary", { communityContext: "" }],
  ])(
    "shows the description that finishing gives when it %s",
    async (_, change) => {
      const draft = { ...DRAFT, summary: "We share a kitchen.", ...change };
      const finished = buildPublishPayload(draft);
      const name = await open(draft);
      expect(name.nextElementSibling?.textContent).toBe(
        finished.ok ? finished.summary : null,
      );
    },
  );

  it("shows only the name while nothing is chosen", async () => {
    const name = await open({ title: "Juniper Street Food Share" });
    expect(name).toBeInTheDocument();
    expect(sectionNames()).toEqual([]);
  });

  it("names a community without a name as Review does", async () => {
    const { title: _title, ...unnamed } = DRAFT;
    expect(await open(unnamed)).toHaveTextContent("Your community");
    expect(sectionNames()).toEqual(["Values", "Communication"]);
  });

  it("leaves the stored draft as it is", async () => {
    await open(DRAFT);
    const stored = localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY);
    // Long enough for a change to be stored.
    await new Promise((done) => setTimeout(done, 700));
    expect(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toBe(stored);
    expect(JSON.parse(stored!)).toMatchObject(DRAFT);
    expect(nav.replace).not.toHaveBeenCalled();
  });

  it.each(["", "reviewReturn=final-review", "reviewReturn=edit-rule"])(
    "goes to the first step when there is nothing to read: %s",
    async (search) => {
      nav.search = search;
      renderWithStoredDraft(<ReadRuleScreen />);
      await waitFor(() =>
        expect(nav.replace).toHaveBeenCalledWith("/create/informational"),
      );
    },
  );

  it("waits for the finished Rule that is being edited", async () => {
    writeLastPublishedRule({
      id: "rule-1",
      title: "Juniper Street Food Share",
      document: { sections: [] },
    });
    nav.search = "reviewReturn=edit-rule";
    renderWithStoredDraft(<ReadRuleScreen />);
    await new Promise((done) => setTimeout(done, 50));
    expect(nav.replace).not.toHaveBeenCalled();
  });
});
