import { FOCUS } from "../../_components/focus";

export const DIGITS = "font-[family-name:var(--font-eb-garamond)]";
export const SANS = "font-[family-name:var(--font-instrument)] font-medium";
/** Up to 374 the page is drawn at .82, so 14 has to start at 14.7 to stay above 12. */
export const SIZE_14 = "text-[14px] leading-[18px] max-[375px]:text-[14.7px]";
export const LABEL = `${SIZE_14} font-semibold! lg:text-[16px] lg:leading-[21px] ${SANS}`;

const BUTTON = `cursor-pointer bg-[#141517] font-semibold! text-[#d3e6ee] -outline-offset-4! print:hidden ${FOCUS} ${SANS}`;

export const SOLID = `min-h-[46px] px-[18px] py-3 text-[15px] leading-[18px] lg:text-[16px] lg:leading-[21px] ${BUTTON}`;
export const SMALL_SOLID = `min-h-10 px-2.5 py-2 text-[13px] leading-[18px] max-[375px]:text-[14.7px] lg:px-4 lg:py-3 lg:text-[16px] lg:leading-[21px] ${BUTTON}`;

/** What people write, in the page's own type. */
export const WRITING =
  "font-[family-name:var(--font-sorts-mill-goudy)] text-[19px] leading-[27px] lg:text-[21px] lg:leading-[30px]";
/** The line under a box to write in. */
export const LINE = "border-b-[1.5px] border-black";
