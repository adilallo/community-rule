import "@testing-library/jest-dom/vitest";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import PeopleMap from "../../app/(marketing)/blog/how-chaos-concentrates-control/_components/PeopleMap";
import { renderWithProviders as render, screen } from "../utils/test-utils";

const LABELS = {
  hint: "Tap two people.",
  initials: "Initials",
  add: "Add a person",
  away: "Two weeks away",
  back: "Back again",
  remove: "Remove",
  clear: "Clear",
  nine: "Show the nine",
  print: "Print",
};

const openMap = () =>
  render(
    <PeopleMap id="map" alt="A board of people." labels={LABELS}>
      <figcaption>fig. 2.</figcaption>
    </PeopleMap>,
  );

const button = (name: string) => screen.getByRole("button", { name });
const person = (name: string) =>
  screen.getByRole("button", { name: new RegExp(`^${name}, `) });

describe("PeopleMap", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        disconnect() {}
      },
    );
    HTMLElement.prototype.setPointerCapture = vi.fn();
  });
  afterEach(() => vi.unstubAllGlobals());

  it("joins two people, says so once and keeps the line", async () => {
    const user = userEvent.setup();
    const { unmount } = openMap();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    await user.click(person("M1"));
    expect(person("M1")).toHaveAttribute("aria-pressed", "true");
    await user.click(person("M2"));
    expect(screen.getByRole("status")).toHaveTextContent("M1 and M2 joined.");
    unmount();

    openMap();
    expect(person("M1")).toHaveAccessibleName("M1, joined to M2");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    await user.click(person("M2"));
    await user.click(person("M1"));
    expect(person("M1")).not.toHaveAccessibleName(/M2/);
  });

  it("sends the picked person away and takes them back", async () => {
    const user = userEvent.setup();
    openMap();
    expect(button("Two weeks away")).toBeDisabled();
    expect(button("Remove")).toBeDisabled();
    await user.click(button("Show the nine"));
    await user.click(person("M2"));
    await user.click(button("Two weeks away"));
    expect(screen.getByRole("status")).toHaveTextContent("6 cut off");
    expect(button("Back again")).toHaveFocus();
    await user.click(button("Back again"));
    expect(screen.getByRole("status")).toHaveTextContent("M2 back.");
    await user.click(button("Clear"));
    expect(person("M2")).not.toHaveAccessibleName(/joined to/);
    expect(button("Two weeks away")).toBeDisabled();
  });

  it("works with the keys alone", async () => {
    const user = userEvent.setup();
    openMap();
    await user.type(screen.getByLabelText("Initials"), "RK{Enter}");
    expect(screen.getByLabelText("Initials")).toHaveValue("");
    const newcomer = person("RK");
    newcomer.focus();
    const left = newcomer.style.left;
    await user.keyboard("{ArrowRight}");
    expect(parseFloat(newcomer.style.left) - parseFloat(left)).toBeCloseTo(2);
    await user.keyboard("{Enter}{Escape}");
    expect(newcomer).toHaveAttribute("aria-pressed", "false");
    await user.keyboard("{Delete}");
    expect(newcomer).not.toBeInTheDocument();
    expect(person("M1")).toHaveFocus();
  });
});
