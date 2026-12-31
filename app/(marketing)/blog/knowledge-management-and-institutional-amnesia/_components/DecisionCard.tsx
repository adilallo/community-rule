"use client";

import { useTranslation } from "../../../../contexts/MessagesContext";
import { TypedBlank, TypedBox } from "../../_components/TypedField";
import ZineArt from "../../_components/ZineArt";
import { LABEL, LINE, WRITING } from "./styles";

type Row = "date" | "decided" | "why" | "does" | "checks" | "review";

/** Figma: "004" Cards to copy (26404:388480). A card for one decision and its reason. */
export default function DecisionCard({
  part,
  card,
  labels,
}: {
  part: string;
  /** Its number, which also picks its hill. */
  card: number;
  labels: Record<Row, string>;
}) {
  const t = useTranslation("pages.blogPost.decisionCard");
  const field = (row: Row) => ({
    part,
    name: `${card}-${row}`,
    label: t("field")
      .replace("{label}", () => labels[row])
      .replace("{card}", () => String(card)),
  });
  const line = (row: Row, className = "mt-3") => (
    <label
      className={`flex items-end gap-3 lg:gap-[11px] large-text:block ${className}`}
    >
      <span className={`shrink-0 ${LABEL}`}>{labels[row]}</span>
      <TypedBlank
        {...field(row)}
        className={`h-10 min-w-0 grow px-0! large-text:h-auto large-text:w-full ${WRITING}`}
      />
    </label>
  );
  const box = (row: Row, className = "") => (
    <TypedBox
      {...field(row)}
      className={`min-h-[63px] lg:min-h-[69px] ${LINE} ${className}`}
      textClassName={`py-1 ${WRITING}`}
    />
  );

  return (
    <li className="relative break-inside-avoid border border-current px-4 pt-[44px] pb-[31px]">
      <ZineArt
        name={`004-card-hill-${card}`}
        alt=""
        size={[44, 54]}
        className="absolute top-2 right-3 w-11!"
      />
      {line("date", "mr-[60px]")}
      <label className="mt-3 block">
        <span className={`block ${LABEL}`}>{labels.decided}</span>
        {box("decided")}
      </label>
      <label className="mt-[21px] block lg:mt-[19px]">
        <span className="block text-[58px] leading-[56px] tracking-[-0.02em] lg:text-[84px] lg:leading-[76px]">
          {labels.why}
        </span>
        {box("why", "mt-[5px] lg:mt-[7px]")}
      </label>
      {line("does")}
      {line("checks")}
      {line("review")}
    </li>
  );
}
