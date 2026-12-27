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
import { act, fireEvent } from "@testing-library/react";
import {
  renderWithProviders as render,
  screen,
  waitFor,
} from "../../utils/test-utils";
import SectionBar from "../../../app/components/navigation/SectionBar";

const SECTIONS = [
  { id: "one", label: "One" },
  { id: "two", label: "Two" },
  { id: "three", label: "Three" },
];

/** Where each heading starts on the page. The bar's own top is 0. */
const PLACES: Record<string, number> = { One: 400, Two: 1000, Three: 1600 };
let scrolled = 0;
/** The furthest this page scrolls: "Three" never reaches the bar. */
const END = 1200;

function scrollTo(top: number) {
  scrolled = Math.min(top, END);
  fireEvent.scroll(document);
}

const bar = () => screen.queryByRole("navigation", { name: "Sections" });

function renderPage() {
  render(
    <>
      <SectionBar sections={SECTIONS} />
      {SECTIONS.map(({ id, label }) => (
        <h2 key={id} id={id}>
          {label}
        </h2>
      ))}
    </>,
  );
}

describe("SectionBar", () => {
  let measured: MockInstance;

  beforeEach(() => {
    scrolled = 0;
    measured = vi
      .spyOn(Element.prototype, "getBoundingClientRect")
      .mockImplementation(function (this: Element) {
        const top = this.matches("h2")
          ? PLACES[this.textContent ?? ""] - scrolled
          : 0;
        return { top, bottom: top } as DOMRect;
      });
    Element.prototype.scrollIntoView = vi.fn(function (this: Element) {
      if (this.matches("h2")) scrollTo(PLACES[this.textContent ?? ""] - 64);
    });
  });

  // Restoring every mock would also empty the setup file's `matchMedia`.
  afterEach(() => {
    measured.mockRestore();
  });

  it("shows once the first heading has passed the top, and names the section being read", async () => {
    renderPage();
    await act(() => new Promise((done) => requestAnimationFrame(done)));
    expect(bar()).toBeNull();

    scrollTo(399);
    await act(() => new Promise((done) => requestAnimationFrame(done)));
    expect(bar()).toBeNull();

    scrollTo(401);
    await waitFor(() => expect(bar()).toHaveTextContent("One"));
    scrollTo(940);
    await waitFor(() => expect(bar()).toHaveTextContent("Two"));
    scrollTo(0);
    await waitFor(() => expect(bar()).toBeNull());
  });

  it("names a last section that is too short to reach the bar", async () => {
    const user = userEvent.setup();
    renderPage();
    scrollTo(500);
    await waitFor(() => expect(bar()).toHaveTextContent("One"));

    await user.click(screen.getByRole("button", { name: "One" }));
    await user.click(screen.getByRole("menuitemradio", { name: "Three" }));

    expect(screen.getByRole("heading", { name: "Three" })).toHaveFocus();
    await waitFor(() => expect(bar()).toHaveTextContent("Three"));

    scrollTo(1100);
    await waitFor(() => expect(bar()).toHaveTextContent("Two"));
  });

  it("hands focus to the first heading when it goes away", async () => {
    renderPage();
    scrollTo(500);
    await waitFor(() => expect(bar()).not.toBeNull());
    act(() => screen.getByRole("button", { name: "One" }).focus());

    scrollTo(0);

    await waitFor(() => expect(bar()).toBeNull());
    expect(screen.getByRole("heading", { name: "One" })).toHaveFocus();
  });
});
