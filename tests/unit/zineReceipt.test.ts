import { describe, expect, it } from "vitest";
import {
  clearAmounts,
  leftOf,
  readReceipt,
  receipt,
  totalsOf,
  type Receipt,
} from "../../app/(marketing)/blog/the-price-of-leaving/_components/receipt";
import { writtenRows } from "../../app/(marketing)/blog/_components/rows";

const example = receipt.getServerSnapshot().value;
const withAmount = (fee: number, amount: string): Receipt => ({
  ...example,
  amounts: example.amounts.map((old, index) => (index === fee ? amount : old)),
});

describe("the receipts of zine 009", () => {
  it("adds up to the printed totals before anyone types", () => {
    expect(totalsOf(example)).toEqual({ without: "$13,640", with: "$2,980" });
  });

  it("puts a fee back to full when the group does not help yet", () => {
    const full = example.full.map((_full, index) => index === 0);
    expect(leftOf({ ...example, full }, 0)).toBe("1,240.00");
    expect(totalsOf({ ...example, full }).with).toBe("$4,220");
  });

  it("never leaves more to pay than the fee itself", () => {
    const small = withAmount(1, "500");
    expect(leftOf(small, 1)).toBe("500.00");
    expect(totalsOf(small)).toEqual({ without: "$10,540", with: "$1,680" });
  });

  it("reads amounts as people type them", () => {
    expect(totalsOf(withAmount(0, "$1,240.50")).without).toBe("$13,640.50");
    expect(totalsOf(withAmount(0, "a lot")).without).toBe("$12,400");
  });

  it("counts an added fee until the group covers it", () => {
    const fee = { name: "Dentist", amount: "300", covered: false };
    expect(totalsOf({ ...example, added: [fee] })).toEqual({
      without: "$13,940",
      with: "$3,280",
    });
    expect(
      totalsOf({ ...example, added: [{ ...fee, covered: true }] }),
    ).toEqual({ without: "$13,940", with: "$2,980" });
  });

  it("empties the amounts and leaves the ticks", () => {
    const full = example.full.map((_full, index) => index === 2);
    const cleared = clearAmounts({
      ...example,
      full,
      added: [{ name: "Dentist", amount: "300", covered: false }],
    });
    expect(totalsOf(cleared)).toEqual({ without: "$0", with: "$0" });
    expect(cleared.full).toEqual(full);
    expect(cleared.added).toEqual([]);
  });

  it("takes from damaged data what it can use", () => {
    expect(readReceipt("nonsense")).toBeNull();
    expect(readReceipt([])).toBeNull();
    const read = readReceipt({
      amounts: ["10", 4],
      full: "yes",
      added: [null, { name: 3, amount: "5" }],
    });
    expect(read?.amounts).toEqual(["10", null, null, null, null, null]);
    expect(read?.full).toEqual(example.full);
    expect(read?.added).toEqual([{ name: "", amount: "5", covered: false }]);
  });
});

describe("writtenRows", () => {
  it("counts up to the last row with words in that table only", () => {
    const words = { "pact-1-0": "a", "groups-4-2": "b", offer: "c" };
    expect(writtenRows(words, "pact")).toBe(2);
    expect(writtenRows(words, "groups")).toBe(5);
    expect(writtenRows(words, "ledger")).toBe(0);
  });
});
