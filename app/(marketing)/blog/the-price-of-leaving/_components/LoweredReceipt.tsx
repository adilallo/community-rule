"use client";

import type { ReactNode } from "react";
import { FOCUS } from "../../_components/focus";
import { useKept } from "../../_components/useKept";
import { useTotals } from "./FeeReceipt";
import { Printed, PrintedRow } from "./Printed";
import { FEES, leftOf, receipt, totalsOf } from "./receipt";

const BLUE = "font-bold text-[#4f92c7] italic";

function LoweredFee({
  lowered,
  onChange,
  name,
  help,
  left,
}: {
  lowered: boolean;
  onChange: (_lowered: boolean) => void;
  name: string;
  help?: string;
  left: string;
}) {
  return (
    <tr className="relative align-top">
      <th
        scope="row"
        className="pt-[3px]! pb-[11px]! max-[375px]:pt-0! max-[375px]:pb-2.5! md:pt-0! md:pb-1.5!"
      >
        <label className="block cursor-pointer after:absolute after:inset-0">
          <span className="flex items-center gap-[13px] text-[length:0.934em] leading-[1.786] max-[375px]:min-h-8 max-[375px]:leading-[1.35] md:min-h-[1.5525em] md:gap-[18px] md:text-[1em] md:leading-[1.35]">
            <input
              type="checkbox"
              checked={lowered}
              onChange={(event) => onChange(event.target.checked)}
              className={`size-7 shrink-0 appearance-none rounded-none border-2 border-[#141414] bg-clip-content p-[5px] checked:bg-[#141414] ${FOCUS}`}
            />
            <span className="min-w-0 break-words">{name}</span>
          </span>
          {help ? (
            <span
              className={`-mr-[4.834em] block text-right text-[length:1.2em] leading-[1.3] md:-mr-[4.87em] md:text-[length:1.15em] large-text:mr-0 ${BLUE} ${lowered ? "" : "invisible"}`}
            >
              {help}
            </span>
          ) : null}
        </label>
      </th>
      <td
        className={`text-right break-words max-[375px]:pt-1.5! ${lowered ? `text-[length:1.2em] leading-[1.39] md:text-[length:1.15em] md:leading-[1.35] ${BLUE}` : "text-[length:0.934em] leading-[1.786] md:text-[1em] md:leading-[1.5525]"}`}
      >
        {left}
      </td>
    </tr>
  );
}

/** Figma: "009 The Price of Leaving" (26404:395074), the receipt at the end. */
export function LoweredReceipt({
  caption,
  children,
}: {
  /** With {without} and {with} where the two totals go. */
  caption: string;
  /** The line that says how to use it. */
  children: ReactNode;
}) {
  const { value } = useKept(receipt);
  const { status, say } = useTotals();
  const totals = totalsOf(value);

  return (
    <>
      <table className="mt-3 max-lg:text-wrap large-text:block large-text:[&_:is(thead,tbody,tr,td,th)]:block">
        <caption className="sr-only">
          {caption
            .replace("{without}", totals.without)
            .replace("{with}", totals.with)}
        </caption>
        <colgroup>
          <col />
          <col className="w-[5.8em] md:w-[5.6em]" />
        </colgroup>
        <thead>
          <PrintedRow character="-" />
          <tr className="max-md:text-[length:min(1em,calc((100cqw-48px)/21))] max-md:large-text:text-[1em]">
            <th
              scope="col"
              className="whitespace-nowrap large-text:whitespace-normal"
            >
              <span className="flex gap-[0.6em]">
                EXIT FEES WITH A GROUP
                <span className="-mr-[0.8em] max-[375px]:-mr-[2.4em] flex min-w-0 flex-1 large-text:hidden">
                  <Printed character="." />
                </span>
              </span>
            </th>
            <th scope="col" className="text-right!">
              EXAMPLE
            </th>
          </tr>
          <PrintedRow character="-" />
          <tr>
            <td colSpan={2}>{children}</td>
          </tr>
        </thead>
        <tbody>
          <PrintedRow character="-" />
          {FEES.map(({ name, help }, index) => (
            <LoweredFee
              key={name}
              name={name}
              help={help}
              left={leftOf(value, index)}
              lowered={!value.full[index]}
              onChange={(lowered) => {
                receipt.update((kept) => ({
                  ...kept,
                  full: kept.full.map((old, fee) =>
                    fee === index ? !lowered : old,
                  ),
                }));
                say();
              }}
            />
          ))}
          {value.added.map(({ name, amount, covered }, index) =>
            name || amount ? (
              <LoweredFee
                key={index}
                name={name}
                left={covered ? "0.00" : amount}
                lowered={covered}
                onChange={(lowered) => {
                  receipt.update((kept) => ({
                    ...kept,
                    added: kept.added.map((fee, line) =>
                      line === index ? { ...fee, covered: lowered } : fee,
                    ),
                  }));
                  say();
                }}
              />
            ) : null,
          )}
          <PrintedRow character="-" />
          <tr>
            <th
              scope="row"
              className="whitespace-nowrap large-text:whitespace-normal"
            >
              <span className="flex gap-[0.6em]">
                TOTAL WITHOUT A GROUP
                <span className="-mr-[0.8em] flex min-w-0 flex-1 large-text:hidden">
                  <Printed character="." />
                </span>
              </span>
            </th>
            <td className="relative text-right before:absolute before:top-[0.45em] before:-right-1.5 before:h-1 before:w-[calc(100cqw-36px)] before:bg-[#4f92c7] md:before:w-[calc(100cqw-148px)] lg:before:w-[676px]">
              <del className="no-underline">{totals.without}</del>
            </td>
          </tr>
          <tr className="align-top">
            <th
              scope="row"
              className="pt-[9px]! font-bold! whitespace-nowrap md:pt-[41px]! lg:pt-[50px]! large-text:whitespace-normal"
            >
              TOTAL WITH A GROUP
            </th>
            <td className="pt-[38px]! md:pt-[26px]! lg:pt-[30px]! large-text:pb-6!">
              <span
                className={`flex justify-end pr-[calc(5.5px+0.45em)] text-[length:min(10.6cqw,42px)] leading-[1.1] md:pr-[38px] md:text-[60px] lg:pr-11 lg:text-[72px] max-md:large-text:text-[length:min(8cqw,42px)] ${BLUE}`}
              >
                <span className="relative shrink-0">
                  {totals.with}
                  <svg
                    aria-hidden="true"
                    viewBox="-4 -4 322 116"
                    preserveAspectRatio="none"
                    className="absolute top-[-0.22em] left-[-0.45em] h-[1.61em] w-[calc(100%+0.87em)] fill-none stroke-[#4f92c7] stroke-[6.2]"
                    strokeLinecap="round"
                  >
                    <path d="M293.3 18.7C237.8.4 141.6-2.9 74.5 2.1 13.2 7.1-1.4 28.8.1 57.2c1.5 35 74.4 51.7 170.7 50.1C267 105.6 315.1 85.6 313.7 52.2 312.2 22.2 258.3 5.4 185.3 3.8" />
                  </svg>
                </span>
              </span>
            </td>
          </tr>
        </tbody>
      </table>
      {status}
    </>
  );
}
