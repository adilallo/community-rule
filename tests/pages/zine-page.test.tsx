import "@testing-library/jest-dom/vitest";
import type { ReactElement } from "react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CREATE_FLOW_ANONYMOUS_KEY } from "../../app/(app)/create/utils/anonymousDraftStorage";
import NotAllAtOnce from "../../app/(marketing)/blog/not-all-at-once/page";
import {
  renderWithProviders as render,
  screen,
  waitFor,
} from "../utils/test-utils";

const push = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push, replace: vi.fn(), prefetch: vi.fn() }),
}));

vi.mock("next/font/google", () => {
  const font = () => ({ variable: "" });
  return { Archivo: font, Courier_Prime: font, STIX_Two_Text: font };
});

vi.mock("../../lib/requestSiteOrigin", () => ({
  getRequestSiteOrigin: async () => "https://communityrule.info",
}));

async function openZine() {
  // The page's outer part is an async server component, which a browser render
  // cannot wait for.
  const page = NotAllAtOnce() as ReactElement<object>;
  const outer = page.type as (_props: object) => Promise<ReactElement>;
  render(await outer(page.props));
}

describe("a zine's page", () => {
  beforeEach(() => {
    window.localStorage.clear();
    push.mockReset();
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it("asks before Create rule deletes a draft", async () => {
    const draft = JSON.stringify({ title: "Oak Court" });
    window.localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, draft);
    const user = userEvent.setup();
    await openZine();

    await user.click(screen.getByRole("link", { name: "Create rule" }));
    await screen.findByRole("dialog", {
      name: "Delete your draft and start a new Rule?",
    });
    expect(push).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Keep my draft" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toBe(draft);
    expect(push).not.toHaveBeenCalled();
  });
});
