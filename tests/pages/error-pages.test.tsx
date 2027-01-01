import "@testing-library/jest-dom/vitest";
import { render as renderAlone } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { renderWithProviders, screen } from "../utils/test-utils";
import AdminError from "../../app/(admin)/error";
import AppError from "../../app/(app)/error";
import ProfileError from "../../app/(app)/profile/error";
import CaseStudyError from "../../app/(marketing-case-study)/error";
import MarketingError from "../../app/(marketing)/error";
import RootError from "../../app/error";
import GlobalError from "../../app/global-error";

vi.mock("../../lib/create/loginRequests", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/create/loginRequests")>()),
  fetchAuthSession: vi.fn(async () => ({ user: null })),
}));

async function expectWaysOn(retry: () => void) {
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Something went wrong. Try again.",
  );
  expect(screen.getByRole("link", { name: "Go back home" })).toHaveAttribute(
    "href",
    "/",
  );
  await userEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(retry).toHaveBeenCalledTimes(1);
}

describe("error pages", () => {
  it.each([
    ["marketing", MarketingError],
    ["admin", AdminError],
    ["profile", ProfileError],
  ])("%s: leaves the header to its layout", async (_name, ErrorPage) => {
    const retry = vi.fn();
    renderWithProviders(<ErrorPage unstable_retry={retry} />);
    await expectWaysOn(retry);
    expect(screen.queryByRole("banner")).toBeNull();
    expect(screen.queryByRole("main")).toBeNull();
  });

  it.each([
    ["app", AppError],
    ["case study", CaseStudyError],
  ])("%s: brings header, main and footer", async (_name, ErrorPage) => {
    const retry = vi.fn();
    renderWithProviders(<ErrorPage unstable_retry={retry} />);
    await expectWaysOn(retry);
    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("main")).toContainElement(
      screen.getByRole("alert"),
    );
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
  });

  // Rendered without providers: it stands in for the layouts that hold them.
  it("root: brings its own words, header, main and footer", async () => {
    const retry = vi.fn();
    renderAlone(<RootError unstable_retry={retry} />);
    await expectWaysOn(retry);
    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(
      /\b(pages|modals|footer|header|controlsChrome)\.[a-z]/,
    );
  });

  it("global: is a whole document with real words in it", () => {
    const html = renderToStaticMarkup(<GlobalError unstable_retry={vi.fn()} />);
    expect(html).toMatch(/^<html lang="en"/);
    expect(html).toContain("--font-inter:system-ui");
    expect(html).toContain("Something went wrong. Try again.");
    expect(html).toContain("Go back home");
    expect(html).not.toMatch(/(pages|modals|controlsChrome)\.[a-z]/);
  });
});
