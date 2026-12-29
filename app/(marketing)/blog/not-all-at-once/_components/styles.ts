import { FOCUS } from "../../_components/focus";

export const SANS = "font-[family-name:var(--font-archivo)] font-bold";
export const MONO = "font-[family-name:var(--font-courier)]";
export const CAPTION = `text-[16px] leading-5 ${MONO}`;

/** The outline sits inside, because the words have the color of the page. */
export const SOLID = `min-h-11 cursor-pointer bg-[#12110e] px-[18px] py-2.5 text-[17px] leading-6 text-[#f8e45c] -outline-offset-4! hover:bg-[#3b3829] print:hidden ${FOCUS} ${SANS}`;
