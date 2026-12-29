import { useState } from "react";
import { describe, expect, it } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders as render, screen } from "../utils/test-utils";
import { MethodCardChoicesField } from "../../app/(app)/create/components/MethodCardEditor/MethodCardChoicesField";
import { MAX_PART_CHOICES } from "../../lib/create/customMethodCardFieldBlocks";

function Field({ start }: { start: string[] }) {
  const [choices, setChoices] = useState(start);
  return (
    <>
      <MethodCardChoicesField
        label="Which choices do people have?"
        addLabel="Add a choice"
        hint="Tap one to leave it out."
        choices={choices}
        onChange={setChoices}
      />
      <output>{choices.join(", ")}</output>
    </>
  );
}

const chip = (name: string) => screen.getByRole("button", { name });
const stored = () => screen.getByRole("status").textContent;

describe("MethodCardChoicesField", () => {
  it("leaves out a choice that is off and takes it back in its place", async () => {
    const user = userEvent.setup();
    render(<Field start={["Any member", "Key holders", "Guests"]} />);

    await user.click(chip("Key holders"));
    expect(stored()).toBe("Any member, Guests");
    expect(chip("Key holders")).toHaveAttribute("aria-pressed", "false");
    expect(chip("Key holders")).toHaveFocus();

    await user.click(chip("Key holders"));
    expect(stored()).toBe("Any member, Key holders, Guests");
  });

  it("turns a choice on again when someone types it", async () => {
    const user = userEvent.setup();
    render(<Field start={["Any member", "Key holders"]} />);

    await user.click(chip("Any member"));
    await user.click(chip("Add a choice"));
    await user.keyboard("Any member{Enter}");
    expect(stored()).toBe("Any member, Key holders");
    expect(screen.getAllByRole("button", { name: "Any member" })).toHaveLength(
      1,
    );
  });

  it("holds no more choices than a section can store", async () => {
    const user = userEvent.setup();
    const names = Array.from(
      { length: MAX_PART_CHOICES },
      (_, index) => `Choice ${index + 1}`,
    );
    render(<Field start={names} />);
    expect(
      screen.queryByRole("button", { name: "Add a choice" }),
    ).not.toBeInTheDocument();

    await user.click(chip("Choice 1"));
    await user.click(chip("Add a choice"));
    await user.keyboard("One more{Enter}");
    expect(chip("Choice 1")).toBeDisabled();
    expect(
      screen.queryByRole("button", { name: "Add a choice" }),
    ).not.toBeInTheDocument();
  });
});
