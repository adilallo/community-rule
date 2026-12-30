import localFont from "next/font/local";
import "./bricolageGrotesque.css";

// No size axis: every heading style fixes it at 14, which is how this file is
// drawn. A style with another size would need the file with that axis.
export const bricolageGrotesque = localFont({
  src: "./bricolage-grotesque-latin.woff2",
  weight: "200 800",
  variable: "--font-bricolage-grotesque",
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD",
    },
  ],
  fallback: ["bricolageGrotesque More", "system-ui", "arial"],
  adjustFontFallback: false,
});
