import "@testing-library/jest-dom/vitest";
import type { ReactElement } from "react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CREATE_FLOW_ANONYMOUS_KEY } from "../../app/(app)/create/utils/anonymousDraftStorage";
import ZinePage from "../../app/(marketing)/blog/_components/ZinePage";
import NotAllAtOnce from "../../app/(marketing)/blog/not-all-at-once/page";
import { ZINE_NUMBERS } from "../../lib/zines";
import blogPost from "../../messages/en/pages/blogPost.json";
import { renderWithProviders as render, screen } from "../utils/test-utils";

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

  it("Create rule opens the first step and leaves the draft", async () => {
    const draft = JSON.stringify({ title: "Oak Court" });
    window.localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, draft);
    const user = userEvent.setup();
    await openZine();

    await user.click(screen.getByRole("link", { name: "Create rule" }));
    expect(push).toHaveBeenCalledWith("/create/informational");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toBe(draft);
  });

  it.each(ZINE_NUMBERS)("zine %s says nothing about a PDF", async (number) => {
    render(await ZinePage({ number, children: <h1>A zine</h1> }));

    expect(
      screen.getByRole("link", { name: "Create rule" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: blogPost.printZine.ariaLabel }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/PDF|sheets/)).not.toBeInTheDocument();
    expect(screen.queryByText(blogPost.printZine.fold)).not.toBeInTheDocument();
  });

  it("Structure Before Crisis has its PDF above and below the zine", async () => {
    render(
      await ZinePage({
        number: "structure-before-crisis",
        children: <h1>A zine</h1>,
      }),
    );

    const links = screen.getAllByRole("link", {
      name: blogPost.printZine.ariaLabel,
    });
    expect(links).toHaveLength(2);
    for (const link of links) {
      expect(link).toHaveAttribute(
        "href",
        "/zines/structure-before-crisis-to-print.pdf",
      );
    }
    expect(
      screen.getAllByText("PDF, 36 pages on 9 sheets of letter paper"),
    ).toHaveLength(2);
    expect(screen.getByText(blogPost.printZine.fold)).toBeInTheDocument();
  });
});
