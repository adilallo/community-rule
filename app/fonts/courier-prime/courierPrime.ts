import "./courierPrime.css";
import localFont from "next/font/local";

export const courierPrime = localFont({
  src: [
    { path: "./courier-prime-latin.woff2", weight: "400", style: "normal" },
    {
      path: "./courier-prime-bold-latin.woff2",
      weight: "700",
      style: "normal",
    },
    {
      path: "./courier-prime-italic-latin.woff2",
      weight: "400",
      style: "italic",
    },
    {
      path: "./courier-prime-bold-italic-latin.woff2",
      weight: "700",
      style: "italic",
    },
  ],
  variable: "--font-courier",
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD",
    },
  ],
  fallback: ["courierPrime More", "courierPrime Fallback"],
  adjustFontFallback: false,
});
