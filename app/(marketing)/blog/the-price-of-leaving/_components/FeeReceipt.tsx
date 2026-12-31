"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { useTranslation } from "../../../../contexts/MessagesContext";
import PrintPart from "../../_components/PrintPart";
import { FOCUS } from "../../_components/focus";
import { useKept } from "../../_components/useKept";
import { Printed, PrintedRow } from "./Printed";
import {
  amountOf,
  clearAmounts,
  FEES,
  receipt,
  totalsOf,
  type AddedFee,
} from "./receipt";

const INPUT = `h-[42px] w-full min-w-0 rounded-none border-b-2 border-current bg-transparent text-[16px] [color-scheme:light] caret-current md:h-9 md:text-[1em] lg:h-[1.7em] large-text:h-auto ${FOCUS}`;
const AMOUNT = `text-right not-focus:not-hover:min-[375px]:max-md:border-transparent not-focus:not-hover:lg:border-transparent ${INPUT}`;
const ROW =
  "flex min-h-11 items-center gap-[0.6em] md:min-h-[38px] lg:min-h-[1.79em]";

const feeId = (line: number) => `fee-${line + 1}`;

const changeAdded = (line: number, change: Partial<AddedFee>) =>
  receipt.update((kept) => ({
    ...kept,
    added: kept.added.map((fee, index) =>
      index === line ? { ...fee, ...change } : fee,
    ),
  }));

/** Reads both totals out, once a changed amount is left or a line is ticked. */
export function useTotals() {
  const t = useTranslation("pages.blogPost.receipt");
  const [said, setSaid] = useState("");
  const say = () => {
    const totals = totalsOf(receipt.getSnapshot().value);
    setSaid(
      t("totals")
        .replace("{without}", totals.without)
        .replace("{with}", totals.with),
    );
  };
  const status = (
    <p role="status" className="sr-only">
      {said}
    </p>
  );
  return { status, say };
}

function Dotted({ htmlFor, children }: { htmlFor: string; children: string }) {
  return (
    <label htmlFor={htmlFor} className={ROW}>
      <span className="min-w-0 leading-5 max-md:pb-1.5 md:leading-[1.35]">
        {children}
      </span>
      <span className="flex min-w-0 flex-1 max-md:pb-1.5 max-md:large-text:hidden">
        <Printed character="." />
      </span>
    </label>
  );
}

/** Figma: "009 The Price of Leaving" (26404:395074), the receipt on the cover. */
export function FeeReceipt() {
  const t = useTranslation("pages.blogPost.receipt");
  const { value } = useKept(receipt);
  const { status, say } = useTotals();
  const { without } = totalsOf(value);

  return (
    <>
      <table className="mt-[14.4px] max-lg:text-wrap md:mt-[0.8em] lg:mt-[18px] max-md:large-text:block max-md:large-text:[&_:is(thead,tbody,tr,td,th)]:block">
        <colgroup>
          <col />
          <col className="w-[5.6em] md:w-[7.2em] lg:w-[7.1em]" />
        </colgroup>
        <thead>
          <PrintedRow character="-" />
          <tr className="max-md:text-[length:min(1em,calc((100cqw-48px)/21.6))] max-md:large-text:text-[1em]">
            <th
              scope="col"
              className="whitespace-nowrap large-text:whitespace-normal"
            >
              <span className="flex gap-[0.6em]">
                EXIT FEES WITHOUT A GROUP
                <span className="-mr-[2.2em] flex min-w-0 flex-1 md:-mr-[2.5em] large-text:hidden">
                  <Printed character="." />
                </span>
              </span>
            </th>
            <th scope="col" className="text-right!">
              EXAMPLE
            </th>
          </tr>
        </thead>
        <tbody>
          <PrintedRow character="-" />
          {FEES.map(({ name }, index) => (
            <tr key={name}>
              <th scope="row">
                <Dotted htmlFor={feeId(index)}>{name}</Dotted>
              </th>
              <td>
                <input
                  id={feeId(index)}
                  inputMode="decimal"
                  autoComplete="off"
                  value={amountOf(value, index)}
                  onChange={(event) => {
                    const amount = event.target.value;
                    receipt.update((kept) => ({
                      ...kept,
                      amounts: kept.amounts.map((old, fee) =>
                        fee === index ? amount : old,
                      ),
                    }));
                  }}
                  onBlur={say}
                  className={AMOUNT}
                />
              </td>
            </tr>
          ))}
          {value.added.map(({ name, amount }, index) => (
            <tr key={index}>
              <th scope="row">
                <span className={`pr-[0.6em] ${ROW}`}>
                  <input
                    id={feeId(FEES.length + index)}
                    aria-label={t("fee")}
                    autoComplete="off"
                    value={name}
                    onChange={(event) =>
                      changeAdded(index, { name: event.target.value })
                    }
                    className={INPUT}
                  />
                </span>
              </th>
              <td>
                <input
                  aria-label={t("dollars")}
                  inputMode="decimal"
                  autoComplete="off"
                  value={amount}
                  onChange={(event) =>
                    changeAdded(index, { amount: event.target.value })
                  }
                  onBlur={say}
                  className={`text-right ${INPUT}`}
                />
              </td>
            </tr>
          ))}
          <PrintedRow character="-" />
          <tr>
            <th id="total" scope="row" colSpan={2}>
              TOTAL WITHOUT A GROUP
            </th>
          </tr>
          <tr>
            <td
              colSpan={2}
              headers="total"
              // A longer number gets smaller, so that it stays on the paper.
              style={{ "--ch": Math.max(7, without.length) } as CSSProperties}
              className="pt-[7px]! text-[length:calc((100cqw-48px)/(var(--ch)*0.603))] leading-[calc((100cqw-48px)/4.908)] font-bold text-[#4f92c7] md:pt-[15.4px]! md:text-[length:calc((100cqw-136px)/(var(--ch)*0.603))] md:leading-[calc((100cqw-136px)/4.908)] lg:pt-3.5! lg:text-[length:calc(139.8*var(--px)*7/var(--ch))] lg:leading-[calc(120.2*var(--px))] max-md:large-text:text-[length:calc((100cqw-48px)/(var(--ch)*1.206))] md:max-lg:large-text:text-[length:calc((100cqw-136px)/(var(--ch)*1.206))] lg:large-text:text-[length:calc(110*var(--px)*7/var(--ch))] large-text:leading-none"
            >
              {without}
            </td>
          </tr>
          <PrintedRow character="-" />
          <tr>
            <th scope="row">
              <Dotted htmlFor="savings">SAVINGS ON HAND</Dotted>
            </th>
            <td>
              <input
                id="savings"
                inputMode="decimal"
                autoComplete="off"
                value={value.savings ?? "0.00"}
                onChange={(event) => {
                  const savings = event.target.value;
                  receipt.update((kept) => ({ ...kept, savings }));
                }}
                className={AMOUNT}
              />
            </td>
          </tr>
          <PrintedRow character="=" />
        </tbody>
      </table>
      {status}
    </>
  );
}

export function FeeReceiptButtons({
  target,
  className,
  buttonClassName,
  addLabel,
  clearLabel,
  children,
}: {
  /** The id of the receipt, which is all that Print prints. */
  target: string;
  className: string;
  buttonClassName: string;
  addLabel: string;
  clearLabel: string;
  /** The words on the Print button. */
  children: ReactNode;
}) {
  const focus = (line: number) => document.getElementById(feeId(line))?.focus();

  return (
    <div className={`print:hidden ${className}`}>
      <button
        type="button"
        onClick={() => {
          flushSync(() =>
            receipt.update((kept) => ({
              ...kept,
              added: [...kept.added, { name: "", amount: "", covered: false }],
            })),
          );
          focus(FEES.length + receipt.getSnapshot().value.added.length - 1);
        }}
        className={`${FOCUS} ${buttonClassName}`}
      >
        {addLabel}
      </button>
      <button
        type="button"
        onClick={() => {
          receipt.update(clearAmounts);
          focus(0);
        }}
        className={`${FOCUS} ${buttonClassName}`}
      >
        {clearLabel}
      </button>
      <PrintPart target={target} className={buttonClassName}>
        {children}
      </PrintPart>
    </div>
  );
}
