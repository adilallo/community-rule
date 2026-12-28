import "@testing-library/jest-dom/vitest";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  FeeReceipt,
  FeeReceiptButtons,
} from "../../app/(marketing)/blog/the-price-of-leaving/_components/FeeReceipt";
import Ledger from "../../app/(marketing)/blog/the-price-of-leaving/_components/Ledger";
import LowerOrRaise from "../../app/(marketing)/blog/the-price-of-leaving/_components/LowerOrRaise";
import { LoweredReceipt } from "../../app/(marketing)/blog/the-price-of-leaving/_components/LoweredReceipt";
import {
  renderWithProviders as render,
  screen,
  within,
} from "../utils/test-utils";

function openReceipts() {
  return render(
    <>
      <div id="first" data-testid="first">
        <FeeReceipt />
      </div>
      <FeeReceiptButtons
        target="first"
        className=""
        buttonClassName=""
        addLabel="Add a line"
        clearLabel="Clear"
      >
        Print
      </FeeReceiptButtons>
      <div data-testid="second">
        <LoweredReceipt caption="From {without} to {with}.">
          Untick what your group does not have yet.
        </LoweredReceipt>
      </div>
    </>,
  );
}

const first = () => within(screen.getByTestId("first"));
const second = () => within(screen.getByTestId("second"));
const fee = (name: string) => first().getByRole("textbox", { name });
const press = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

describe("the receipts of zine 009", () => {
  beforeEach(() => window.localStorage.clear());

  it("changes both totals with an amount, and keeps it", async () => {
    const user = userEvent.setup();
    const { unmount } = openReceipts();
    await user.clear(fee("TRAINING DEBT"));
    await user.type(fee("TRAINING DEBT"), "500");
    expect(screen.getByTestId("first")).toHaveTextContent("$8,640");
    expect(screen.getByTestId("second")).toHaveTextContent("$8,640");
    unmount();

    openReceipts();
    expect(fee("TRAINING DEBT")).toHaveValue("500");
  });

  it("says the totals once, after the amount is typed", async () => {
    const user = userEvent.setup();
    openReceipts();
    await user.clear(fee("TRAINING DEBT"));
    expect(first().getByRole("status")).toBeEmptyDOMElement();
    await user.tab();
    expect(first().getByRole("status")).toHaveTextContent(
      "Total without a group $8,140. Total with a group $2,980.",
    );
  });

  it("puts a fee back to full when its box is unticked", async () => {
    const user = userEvent.setup();
    openReceipts();
    const box = second().getByRole("checkbox", { name: /^INSURANCE/ });
    expect(box).toBeChecked();
    await user.click(box);
    expect(box).not.toBeChecked();
    expect(second().getByRole("status")).toHaveTextContent("$4,220");
  });

  it("adds a fee to both receipts and takes it away on Clear", async () => {
    const user = userEvent.setup();
    openReceipts();
    await press("Add a line");
    expect(fee("Exit fee")).toHaveFocus();
    await user.keyboard("Dentist");
    await user.type(fee("Dollars"), "300");
    expect(
      second().getByRole("checkbox", { name: "Dentist" }),
    ).not.toBeChecked();
    expect(screen.getByTestId("second")).toHaveTextContent("$3,280");

    await press("Clear");
    expect(second().queryByRole("checkbox", { name: "Dentist" })).toBeNull();
    expect(first().queryByRole("textbox", { name: "Exit fee" })).toBeNull();
    expect(fee("INSURANCE BETWEEN JOBS")).toHaveValue("");
    expect(fee("INSURANCE BETWEEN JOBS")).toHaveFocus();
  });

  it("prints only its own receipt", async () => {
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    openReceipts();
    await press("Print");
    expect(print).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("first")).toHaveAttribute("data-print-part");
    print.mockRestore();
  });
});

describe("the sheet and the question of zine 009", () => {
  beforeEach(() => window.localStorage.clear());

  it("adds a row and keeps it with its words", async () => {
    const sheet = (
      <Ledger
        columns={[{ label: "Date" }, { label: "Dollars", numeric: true }]}
        className=""
        buttonsClassName=""
        buttonClassName=""
        addLabel="Add a line"
        printLabel="Print"
      />
    );
    const user = userEvent.setup();
    const { unmount } = render(sheet);
    expect(screen.getAllByRole("row")).toHaveLength(9);
    await press("Add a line");
    expect(screen.getAllByRole("row")).toHaveLength(10);
    await user.type(
      screen.getByRole("textbox", { name: "Dollars, line 9" }),
      "40",
    );
    unmount();

    render(sheet);
    expect(
      screen.getByRole("textbox", { name: "Dollars, line 9" }),
    ).toHaveValue("40");
  });

  it("takes one of the two answers", async () => {
    const user = userEvent.setup();
    render(
      <>
        <h2 id="question">Does it lower the price?</h2>
        <LowerOrRaise
          answers={["Lower", "Raise"]}
          labelId="question"
          className=""
        />
      </>,
    );
    expect(
      screen.getByRole("radiogroup", { name: "Does it lower the price?" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "Lower" }));
    await user.click(screen.getByRole("radio", { name: "Raise" }));
    expect(screen.getByRole("radio", { name: "Lower" })).not.toBeChecked();
    expect(screen.getByRole("radio", { name: "Raise" })).toBeChecked();
  });
});
