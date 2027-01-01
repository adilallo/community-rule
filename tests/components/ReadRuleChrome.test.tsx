import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import { CREATE_FLOW_ANONYMOUS_KEY } from "../../app/(app)/create/utils/anonymousDraftStorage";
import { createFlowStateForEditingPublishedRule } from "../../lib/create/beginEditingPublishedRule";
import { writeLastPublishedRule } from "../../lib/create/lastPublishedRule";
import {
  cleanup,
  renderWithProviders as render,
  screen,
  waitFor,
} from "../utils/test-utils";

const nav = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  search: "",
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: nav.push,
    replace: nav.replace,
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => "/create/read",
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
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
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
});
