import "@testing-library/jest-dom/vitest";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  CardAnswer,
  CardQuestions,
} from "../../app/(marketing)/blog/resolving-active-conflicts/_components/WallCard";
import { renderWithProviders as render, screen } from "../utils/test-utils";

const KEY = "zine-005";

function openPage() {
  return render(
    <>
      <div id="card" data-testid="card">
        <CardAnswer question={1} />
        <CardAnswer question={2} />
      </div>
      <CardQuestions
        questions={["Who keeps watch?", "Who is asked?"]}
        numberClassName=""
        card="card"
        saveLabel="Save on this device"
        printLabel="Print the card"
        clearLabel="Clear"
      >
        <p>Pin it to the wall.</p>
      </CardQuestions>
    </>,
  );
}

const box = () => screen.getByRole("checkbox", { name: "Save on this device" });
const answer = (name: string) => screen.getByRole("textbox", { name });

describe("the wall card of zine 005", () => {
  beforeEach(() => window.localStorage.clear());

  it("shows an answer on the card and stores nothing on its own", async () => {
    const user = userEvent.setup();
    openPage();
    await user.type(answer("Who keeps watch?"), "Ana and Bo");
    expect(screen.getByTestId("card")).toHaveTextContent("Ana and Bo");
    expect(box()).not.toBeChecked();
    expect(window.localStorage).toHaveLength(0);
  });

  it("stores while the box is ticked, and brings the answers back", async () => {
    const user = userEvent.setup();
    const { unmount } = openPage();
    await user.type(answer("Who keeps watch?"), "Ana");
    await user.click(box());
    await user.type(answer("Who is asked?"), "Bo");
    unmount();

    openPage();
    expect(answer("Who keeps watch?")).toHaveValue("Ana");
    expect(answer("Who is asked?")).toHaveValue("Bo");
    expect(box()).toBeChecked();

    await user.click(box());
    expect(window.localStorage.getItem(KEY)).toBeNull();
    expect(answer("Who is asked?")).toHaveValue("Bo");
  });

  it("empties the answers, the card and the box on Clear", async () => {
    const user = userEvent.setup();
    openPage();
    await user.type(answer("Who keeps watch?"), "Ana");
    await user.click(box());
    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(screen.getByTestId("card")).not.toHaveTextContent("Ana");
    expect(box()).not.toBeChecked();
    expect(window.localStorage.getItem(KEY)).toBeNull();
    expect(answer("Who keeps watch?")).toHaveFocus();
  });

  it("prints only the card", async () => {
    const user = userEvent.setup();
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    openPage();
    await user.click(screen.getByRole("button", { name: "Print the card" }));
    expect(print).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("card")).toHaveAttribute("data-print-part");
    print.mockRestore();
  });

  it("says so when the browser will not store the answers", async () => {
    const user = userEvent.setup();
    openPage();
    await user.type(answer("Who keeps watch?"), "Ana");
    const full = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new DOMException("full", "QuotaExceededError");
      });
    await user.click(box());
    full.mockRestore();
    expect(screen.getByRole("status")).toHaveTextContent(
      "This browser would not save your answers.",
    );
    expect(box()).not.toBeChecked();
    expect(answer("Who keeps watch?")).toHaveValue("Ana");
  });
});
