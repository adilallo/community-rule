import { createKeptPart } from "../../../../../lib/keptPart";

/** `left` is what remains to pay when the group helps with the fee. */
export const FEES = [
  {
    name: "INSURANCE BETWEEN JOBS",
    example: "1,240.00",
    help: "a co-op job with a health plan",
    left: "0.00",
  },
  {
    name: "MOVING, 2 MONTHS OF RENT",
    example: "3,600.00",
    help: "a mutual aid fund for one month",
    left: "1,800.00",
  },
  {
    name: "TRAINING DEBT",
    example: "5,500.00",
    help: "a lawsuit, as in Colorado",
    left: "0.00",
  },
  {
    name: "ONE MISSED PAYCHECK",
    example: "2,180.00",
    help: "a strike fund and a full fridge",
    left: "1,180.00",
  },
  {
    name: "CHILD CARE, JOB SEARCH",
    example: "480.00",
    help: "neighbors who trade child care",
    left: "0.00",
  },
  {
    name: "TOOLS FOR THE NEXT JOB",
    example: "640.00",
    help: "a tool library the group runs",
    left: "0.00",
  },
];

export interface AddedFee {
  name: string;
  amount: string;
  /** The group covers all of it. */
  covered: boolean;
}

export interface Receipt {
  /** Null is the printed example, which an emptied field must not bring back. */
  amounts: readonly (string | null)[];
  savings: string | null;
  /** The fees the group does not help with yet. */
  full: readonly boolean[];
  added: readonly AddedFee[];
}

const EXAMPLE: Receipt = {
  amounts: FEES.map(() => null),
  savings: null,
  full: FEES.map(() => false),
  added: [],
};

const list = (stored: unknown): unknown[] =>
  Array.isArray(stored) ? stored : [];

const words = (stored: unknown): string | null =>
  typeof stored === "string" ? stored : null;

export function readReceipt(stored: unknown): Receipt | null {
  if (!stored || typeof stored !== "object" || Array.isArray(stored)) {
    return null;
  }
  const { amounts, savings, full, added } = stored as Record<string, unknown>;
  return {
    amounts: FEES.map((_fee, index) => words(list(amounts)[index])),
    savings: words(savings),
    full: FEES.map((_fee, index) => list(full)[index] === true),
    added: list(added).flatMap((line) => {
      if (!line || typeof line !== "object") return [];
      const { name, amount, covered } = line as Record<string, unknown>;
      return [
        {
          name: words(name) ?? "",
          amount: words(amount) ?? "",
          covered: covered === true,
        },
      ];
    }),
  };
}

export const receipt = createKeptPart<Receipt>({
  key: "zine-009-receipt",
  empty: EXAMPLE,
  read: readReceipt,
});

export function clearAmounts({ full }: Receipt): Receipt {
  return { amounts: FEES.map(() => ""), savings: "", full, added: [] };
}

function dollars(typed: string): number {
  return Number.parseFloat(typed.replace(/[^\d.]/g, "")) || 0;
}

function written(amount: number): string {
  return amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

const total = (amounts: number[]): string =>
  `$${written(amounts.reduce((sum, amount) => sum + amount, 0)).replace(/\.00$/, "")}`;

export function amountOf({ amounts }: Receipt, fee: number): string {
  return amounts[fee] ?? FEES[fee].example;
}

export function leftOf(kept: Receipt, fee: number): string {
  const amount = amountOf(kept, fee);
  return kept.full[fee]
    ? amount
    : written(Math.min(dollars(amount), dollars(FEES[fee].left)));
}

export function totalsOf(kept: Receipt): { without: string; with: string } {
  return {
    without: total([
      ...FEES.map((_fee, index) => dollars(amountOf(kept, index))),
      ...kept.added.map(({ amount }) => dollars(amount)),
    ]),
    with: total([
      ...FEES.map((_fee, index) => dollars(leftOf(kept, index))),
      ...kept.added.map(({ amount, covered }) =>
        covered ? 0 : dollars(amount),
      ),
    ]),
  };
}
