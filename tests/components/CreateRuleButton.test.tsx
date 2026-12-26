import { beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import CreateRuleButton from "../../app/components/buttons/CreateRuleButton";
import { CREATE_FLOW_ANONYMOUS_KEY } from "../../app/(app)/create/utils/anonymousDraftStorage";
import { renderWithProviders as render, screen } from "../utils/test-utils";

const push = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push, replace: vi.fn(), prefetch: vi.fn() }),
}));

describe("CreateRuleButton", () => {
  beforeEach(() => {
    window.localStorage.clear();
    push.mockReset();
  });

  it.each([null, JSON.stringify({ title: "Oak Court" })])(
    "opens the first step at once and changes nothing, with %s stored",
    async (draft) => {
      if (draft) window.localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, draft);
      render(<CreateRuleButton>Create rule</CreateRuleButton>);
      await userEvent.click(screen.getByRole("link", { name: "Create rule" }));

      expect(push).toHaveBeenCalledWith("/create/informational");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toBe(
        draft,
      );
    },
  );
});
