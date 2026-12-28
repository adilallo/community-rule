import { FOCUS } from "../../_components/focus";

export const CASLON =
  "font-[family-name:var(--font-libre-caslon-condensed)] font-normal";

const BUTTON = `${CASLON} min-h-11 cursor-pointer px-[18px] py-[9px] text-[22px] leading-6 -outline-offset-4! print:hidden ${FOCUS}`;

export const SOLID = `${BUTTON} bg-black text-white hover:bg-[#629800] hover:text-black`;
export const OUTLINED = `${BUTTON} border-[1.5px] border-black py-[7.5px]! text-black hover:bg-black hover:text-white`;
