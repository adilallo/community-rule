import { describe, it, expect } from "vitest";
import userEvent from "@testing-library/user-event";
import { renderWithProviders as render, screen } from "../utils/test-utils";
import "@testing-library/jest-dom/vitest";
import { CommunitySizeSelectScreen } from "../../app/(app)/create/screens/select/CommunitySizeSelectScreen";

const BANDS = [
  "1 member",
  "2 to 5",
  "6 to 12",
  "13 to 100",
  "More than 100",
] as const;

describe("CommunitySizeSelectScreen", () => {
  it("renders HeaderLockup title", () => {
    render(<CommunitySizeSelectScreen />);
    expect(
      screen.getByRole("heading", {
        name: "How many people have a say in your community’s big decisions?",
      }),
    ).toBeInTheDocument();
  });

  it("asks groups to count people who have a say", () => {
    render(<CommunitySizeSelectScreen />);
    expect(
      screen.getByText(
        "Count the people who have a say in your big decisions. If others take part without a vote, you can say so later in setup.",
      ),
    ).toBeInTheDocument();
  });

  it("renders the five size bands", () => {
    render(<CommunitySizeSelectScreen />);
    expect(
      screen.getAllByRole("radio").map((band) => band.textContent),
    ).toEqual(BANDS);
  });

  it("keeps one band, also when the picked one is pressed again", async () => {
    const user = userEvent.setup();
    render(<CommunitySizeSelectScreen />);
    const picked = () =>
      screen
        .getAllByRole("radio", { checked: true })
        .map((band) => band.textContent);

    await user.click(screen.getByRole("radio", { name: "13 to 100" }));
    expect(picked()).toEqual(["13 to 100"]);
    await user.click(screen.getByRole("radio", { name: "More than 100" }));
    expect(picked()).toEqual(["More than 100"]);
    await user.click(screen.getByRole("radio", { name: "More than 100" }));
    expect(picked()).toEqual(["More than 100"]);
  });
});
