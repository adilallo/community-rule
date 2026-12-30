import "./sortsMillGoudy.css";
import localFont from "next/font/local";

export const sortsMillGoudy = localFont({
  src: [
    { path: "./sorts-mill-goudy-latin.woff2", weight: "400", style: "normal" },
    {
      path: "./sorts-mill-goudy-italic-latin.woff2",
      weight: "400",
      style: "italic",
    },
  ],
  variable: "--font-sorts-mill-goudy",
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD",
    },
  ],
  fallback: ["sortsMillGoudy More", "sortsMillGoudy Fallback"],
  adjustFontFallback: false,
});
