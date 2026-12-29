import "@testing-library/jest-dom/vitest";
import type { ReactElement } from "react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CouldWeLeaveTomorrow from "../../app/(marketing)/blog/digital-mediation-and-the-death-of-nuance/page";
import {
  renderWithProviders as render,
  screen,
  within,
} from "../utils/test-utils";

vi.mock("next/font/google", () => {
  const font = () => ({ variable: "" });
  return {
    Archivo: font,
    Arimo: font,
    Courier_Prime: font,
    IM_Fell_Double_Pica: font,
    IM_Fell_DW_Pica: font,
    IM_Fell_French_Canon: font,
  };
});

/** The article without the site's part around it. */
function openArticle() {
  const page = CouldWeLeaveTomorrow() as ReactElement<{
    children: ReactElement;
  }>;
  render(page.props.children);
}

describe("the forms of zine 008", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => vi.restoreAllMocks());

  it("gives every blank and box a name", () => {
    openArticle();
    for (const field of [
      ...screen.getAllByRole("textbox"),
      ...screen.getAllByRole("checkbox"),
    ]) {
      expect(field).toHaveAccessibleName();
    }
    const person = within(
      screen.getByRole("group", { name: "Slip 4" }),
    ).getByRole("group", { name: "Person 3" });
    expect(within(person).getAllByRole("textbox")).toHaveLength(3);
    expect(within(person).getByRole("checkbox")).toBeInTheDocument();
  });

  it("takes writing and ticks, and stores nothing", async () => {
    openArticle();
    const stores = vi.spyOn(Storage.prototype, "setItem");
    const week = screen.getByRole("textbox", { name: "Week 12, notes" });
    await userEvent.type(week, "Bring the list");
    expect(week).toHaveValue("Bring the list");

    const leave = screen.getByRole("textbox", { name: "We leave which tool" });
    await userEvent.type(leave, "the big app");
    expect(leave).toHaveValue("the big app");

    const yes = screen.getByRole("checkbox", { name: "Yes" });
    await userEvent.click(yes);
    expect(yes).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "No" })).not.toBeChecked();
    expect(stores).not.toHaveBeenCalled();
  });

  it.each([
    ["Print the count", "the-count-form"],
    ["Print the slips", "four-slips"],
    ["Print the twelve weeks", "twelve-weeks"],
    ["Print the questions", "questions-and-pledge"],
  ])("%s prints its own part", async (name, part) => {
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    openArticle();
    await userEvent.click(screen.getByRole("button", { name }));
    expect(print).toHaveBeenCalledOnce();
    const marked = document.querySelectorAll("[data-print-part]");
    expect([...marked].map(({ id }) => id)).toEqual([part]);
    window.dispatchEvent(new Event("beforeprint"));
  });
});
