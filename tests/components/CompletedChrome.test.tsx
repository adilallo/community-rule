import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import { CREATE_FLOW_ANONYMOUS_KEY } from "../../app/(app)/create/utils/anonymousDraftStorage";
import { writeLastPublishedRule } from "../../lib/create/lastPublishedRule";
import {
  cleanup,
  fireEvent,
  renderWithProviders as render,
  screen,
  waitFor,
} from "../utils/test-utils";

const nav = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: nav.push,
    replace: nav.replace,
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => "/create/completed",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("../../lib/create/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../lib/create/api")>();
  return { ...actual, fetchAuthSession: vi.fn(async () => ({ user: null })) };
});

const rule = {
  id: "rule-1",
  title: "Juniper Street Food Share",
  document: {
    sections: [
      {
        categoryName: "Values",
        entries: [{ title: "Solidarity", body: "We share what we have." }],
      },
    ],
  },
};

function renderFlow() {
  return render(
    <CreateFlowLayoutClient>
      <div>step</div>
    </CreateFlowLayoutClient>,
  );
}

describe("header of the finished Rule page", () => {
  beforeEach(() => {
    nav.push.mockReset();
    nav.replace.mockReset();
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    sessionStorage.clear();
  });

  it("offers Share, Export, Edit and Done with a finished Rule", async () => {
    writeLastPublishedRule(rule);
    renderFlow();
    expect(
      await screen.findByRole("button", { name: "Done" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Share/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Export/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Edit/ })).toBeInTheDocument();
  });

  it("offers only the way out when there is no finished Rule", async () => {
    renderFlow();
    expect(
      await screen.findByRole("button", { name: "Done" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Share/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Export/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Edit/ })).toBeNull();
  });

  it("keeps a fresh copy to Edit and Save and exit", async () => {
    writeLastPublishedRule({ ...rule, copiedFromTitle: "Another community" });
    renderFlow();
    expect(
      await screen.findByRole("button", { name: "Save and exit" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Edit/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Share/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Export/ })).toBeNull();
  });

  it("Edit opens Edit your Rule", async () => {
    const user = userEvent.setup();
    writeLastPublishedRule(rule);
    renderFlow();
    await user.click(await screen.findByRole("button", { name: /^Edit/ }));
    await waitFor(() =>
      expect(nav.push).toHaveBeenCalledWith("/create/edit-rule"),
    );
    expect(nav.push).toHaveBeenCalledTimes(1);
  });

  it("asks before Edit replaces another draft, and stays when told no", async () => {
    const user = userEvent.setup();
    const draft = JSON.stringify({ title: "Oak Park Commons" });
    localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, draft);
    writeLastPublishedRule(rule);
    renderFlow();
    await user.click(await screen.findByRole("button", { name: /^Edit/ }));
    const dialog = await screen.findByRole("dialog");
    expect(nav.push).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Keep my draft" }));
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(nav.push).not.toHaveBeenCalled();
    expect(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toContain(
      "Oak Park Commons",
    );
  });

  describe("messages", () => {
    const TITLES = [
      "Markdown is downloaded",
      "Could not export",
      "You are offline",
    ];
    let clicked: MockInstance;
    let refused: MockInstance | undefined;
    const shown = () => TITLES.filter((title) => screen.queryByText(title));
    const download = async (
      user: ReturnType<typeof userEvent.setup>,
      item: string,
    ) => {
      await user.click(await screen.findByRole("button", { name: /^Export/ }));
      await user.click(screen.getByRole("menuitem", { name: item }));
    };

    beforeEach(() => {
      Object.assign(URL, {
        createObjectURL: () => "blob:unit-test",
        revokeObjectURL: () => {},
      });
      clicked = vi
        .spyOn(HTMLAnchorElement.prototype, "click")
        .mockImplementation(() => {});
      writeLastPublishedRule(rule);
    });

    afterEach(() => {
      Reflect.deleteProperty(URL, "createObjectURL");
      Reflect.deleteProperty(URL, "revokeObjectURL");
      clicked.mockRestore();
      refused?.mockRestore();
    });

    it("shows one at a time, and says each time that a file is downloaded", async () => {
      const user = userEvent.setup();
      renderFlow();
      await download(user, "Download Markdown");
      expect(shown()).toEqual(["Markdown is downloaded"]);
      fireEvent(window, new Event("offline"));
      expect(shown()).toEqual(["You are offline"]);
      await download(user, "Download Markdown");
      expect(shown()).toEqual(["Markdown is downloaded"]);
    });

    it("keeps a failed download in front until a download works", async () => {
      const user = userEvent.setup();
      refused = vi
        .spyOn(globalThis, "fetch")
        .mockImplementation(async () => new Response(null, { status: 503 }));
      renderFlow();
      await download(user, "Download PDF");
      await screen.findByText("Could not export");
      fireEvent(window, new Event("offline"));
      expect(shown()).toEqual(["Could not export"]);
      await download(user, "Download Markdown");
      expect(shown()).toEqual(["Markdown is downloaded"]);
    });
  });
});
