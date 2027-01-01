import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import { FinalReviewScreen } from "../../app/(app)/create/screens/review/FinalReviewScreen";
import { ReadRuleScreen } from "../../app/(app)/create/screens/review/ReadRuleScreen";
import { CREATE_FLOW_ANONYMOUS_KEY } from "../../app/(app)/create/utils/anonymousDraftStorage";
import { createFlowStateForEditingPublishedRule } from "../../lib/create/beginEditingPublishedRule";
import { writeLastPublishedRule } from "../../lib/create/lastPublishedRule";
import topNav from "../../messages/en/create/topNav.json";
import {
  cleanup,
  renderWithProviders as render,
  screen,
  waitFor,
  within,
} from "../utils/test-utils";

const nav = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  path: "/create/read",
  search: "",
}));

const router = {
  push: nav.push,
  replace: nav.replace,
  prefetch: vi.fn(),
  back: vi.fn(),
};
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => nav.path,
  useSearchParams: () => new URLSearchParams(nav.search),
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

describe("the bar over the whole Rule", () => {
  beforeEach(() => {
    nav.push.mockReset();
    nav.replace.mockReset();
    nav.path = "/create/read";
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    localStorage.clear();
    sessionStorage.clear();
  });

  it.each(["final-review", "edit-rule"])(
    "has only Back, which opens %s again",
    async (step) => {
      nav.search = `reviewReturn=${step}`;
      localStorage.setItem(
        CREATE_FLOW_ANONYMOUS_KEY,
        JSON.stringify(
          step === "edit-rule"
            ? createFlowStateForEditingPublishedRule(rule)
            : { title: rule.title },
        ),
      );
      if (step === "edit-rule") writeLastPublishedRule(rule);
      render(
        <CreateFlowLayoutClient>
          <div>step</div>
        </CreateFlowLayoutClient>,
      );
      const back = await screen.findByRole("button", { name: "Back" });
      expect(screen.getAllByRole("button")).toEqual([back]);
      expect(screen.getByRole("banner")).toContainElement(back);
      expect(screen.queryByRole("progressbar")).toBeNull();

      await userEvent.setup().click(back);
      await waitFor(() =>
        expect(nav.push).toHaveBeenCalledWith(`/create/${step}`),
      );
      expect(nav.push).toHaveBeenCalledTimes(1);
      expect(nav.replace).not.toHaveBeenCalled();
    },
  );

  it.each([
    [
      "is full",
      () => {
        vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
          throw new DOMException("full", "QuotaExceededError");
        });
      },
    ],
    [
      "is blocked",
      () => {
        for (const name of ["localStorage", "sessionStorage"] as const) {
          vi.spyOn(window, name, "get").mockImplementation(() => {
            throw new DOMException("denied", "SecurityError");
          });
        }
      },
    ],
  ])(
    "keeps a change on the way there and back while the storage %s",
    async (_what, refuse) => {
      const user = userEvent.setup();
      localStorage.setItem(
        CREATE_FLOW_ANONYMOUS_KEY,
        JSON.stringify({ title: rule.title }),
      );
      const page = (path: string) => {
        nav.path = `/create/${path}`;
        nav.search = path === "read" ? "reviewReturn=final-review" : "";
        return (
          <CreateFlowLayoutClient>
            {path === "read" ? <ReadRuleScreen /> : <FinalReviewScreen />}
          </CreateFlowLayoutClient>
        );
      };
      const notice = () => screen.queryByText(topNav.noRoomTitle);

      const { rerender } = render(page("final-review"));
      const editName = (title: string) =>
        screen.findByRole("button", { name: `Edit ${title}` });
      await user.click(await editName(rule.title));
      refuse();
      const dialog = await screen.findByRole("dialog");
      await user.clear(within(dialog).getByRole("textbox"));
      await user.type(within(dialog).getByRole("textbox"), "Juniper Kitchen");
      await user.click(within(dialog).getByRole("button", { name: "Save" }));
      await waitFor(() => expect(notice()).toBeVisible());

      rerender(page("read"));
      expect(
        await screen.findByRole("heading", {
          level: 1,
          name: "Juniper Kitchen",
        }),
      ).toBeVisible();
      await waitFor(() => expect(notice()).toBeNull());
      expect(
        screen.getAllByRole("button").map(({ textContent }) => textContent),
      ).toEqual(["Back"]);

      rerender(page("final-review"));
      expect(await editName("Juniper Kitchen")).toBeVisible();
      await waitFor(() => expect(notice()).toBeVisible());
      expect(nav.replace).not.toHaveBeenCalled();
    },
  );
});
