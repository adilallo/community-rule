import { beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import {
  renderWithProviders as render,
  screen,
  waitFor,
} from "../../utils/test-utils";
import SectionMenu from "../../../app/components/navigation/SectionMenu";

const SECTIONS = [
  { id: "values", label: "Values" },
  { id: "membership", label: "Membership" },
  { id: "kitchen", label: "How we share the kitchen on Juniper Street" },
];

function Page({ currentId = "membership" }: { currentId?: string }) {
  return (
    <>
      <SectionMenu sections={SECTIONS} currentId={currentId} isHeading />
      {SECTIONS.map(({ id, label }) => (
        <section key={id} id={id}>
          <h2>{`${label} heading`}</h2>
        </section>
      ))}
      <p>Plain text</p>
      <button type="button">Another control</button>
    </>
  );
}

const nameButton = () => screen.getByRole("button", { name: "Membership" });

async function openMenu() {
  const user = userEvent.setup();
  render(<Page />);
  await user.click(nameButton());
  return user;
}

describe("SectionMenu", () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
  });

  it("is a heading and a button that says whether its menu is open", async () => {
    const user = userEvent.setup();
    render(<Page />);

    expect(
      screen.getByRole("heading", { level: 2, name: "Membership" }),
    ).toContainElement(nameButton());
    expect(nameButton()).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();

    await user.click(nameButton());

    expect(nameButton()).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("menu", { name: "Sections" })).toHaveAttribute(
      "id",
      nameButton().getAttribute("aria-controls"),
    );
  });

  it("lists every section, checks the current one and starts on it", async () => {
    await openMenu();

    const rows = screen.getAllByRole("menuitemradio");
    expect(rows.map((row) => row.textContent)).toEqual(
      SECTIONS.map(({ label }) => label),
    );
    expect(rows.map((row) => row.getAttribute("aria-checked"))).toEqual([
      "false",
      "true",
      "false",
    ]);
    expect(rows[1]).toHaveFocus();
    expect(rows[1].firstElementChild).not.toHaveClass("invisible");
    expect(rows[2].firstElementChild).toHaveClass("invisible");
  });

  it("moves with the arrow keys, Home and End", async () => {
    const user = await openMenu();
    const rows = screen.getAllByRole("menuitemradio");

    await user.keyboard("{ArrowDown}");
    expect(rows[2]).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(rows[0]).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(rows[2]).toHaveFocus();
    await user.keyboard("{Home}");
    expect(rows[0]).toHaveFocus();
    await user.keyboard("{End}");
    expect(rows[2]).toHaveFocus();
  });

  it("closes on a choice and puts focus on that section's heading", async () => {
    const user = await openMenu();

    await user.click(
      screen.getByRole("menuitemradio", { name: SECTIONS[2].label }),
    );

    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    const heading = screen.getByRole("heading", {
      name: `${SECTIONS[2].label} heading`,
    });
    expect(heading).toHaveFocus();
    expect(heading.scrollIntoView).toHaveBeenCalled();
  });

  it("gives focus back to the button on Escape", async () => {
    const user = await openMenu();

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(nameButton()).toHaveFocus();
  });

  it("gives focus back after a press on plain text, and leaves it on a pressed control", async () => {
    const user = await openMenu();

    await user.click(screen.getByText("Plain text"));
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    await waitFor(() => expect(nameButton()).toHaveFocus());

    await user.click(nameButton());
    const other = screen.getByRole("button", { name: "Another control" });
    await user.click(other);
    await new Promise((done) => requestAnimationFrame(done));
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(other).toHaveFocus();
  });
});
