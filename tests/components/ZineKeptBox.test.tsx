import "@testing-library/jest-dom/vitest";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import KeptBox from "../../app/(marketing)/blog/_components/KeptBox";
import { renderWithProviders as render, screen } from "../utils/test-utils";

const openList = () =>
  render(
    <>
      {["One", "Two"].map((line) => (
        <label key={line}>
          <KeptBox part="zine-test" name={line} />
          {line}
        </label>
      ))}
    </>,
  );

describe("KeptBox", () => {
  beforeEach(() => window.localStorage.clear());

  it("stays ticked until it is unticked", async () => {
    const first = openList();
    await userEvent.click(screen.getByText("Two"));
    first.unmount();

    const second = openList();
    expect(screen.getByRole("checkbox", { name: "One" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Two" })).toBeChecked();
    await userEvent.click(screen.getByText("Two"));
    second.unmount();

    openList();
    expect(screen.getByRole("checkbox", { name: "Two" })).not.toBeChecked();
    expect(window.localStorage.getItem("zine-test")).toBeNull();
  });
});
