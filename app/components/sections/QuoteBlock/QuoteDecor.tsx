/** One drawn petal shape. The card crops it. */
const PETALS =
  "M1056.36 925.563C814.16 1065.47 566.855 1090.57 503.991 981.632C479.306 938.855 486.732 881.772 519.519 819.742C394.981 849.761 297.309 839.488 264.8 783.153C236.253 733.684 263.575 658.435 330.419 577.923C175.854 628.475 49.1677 625.462 11.2294 559.719C-43.6851 464.556 108.141 273.996 350.343 134.091C592.544 -5.81437 833.404 -42.0853 888.318 53.0771C916.865 102.547 889.544 177.796 822.701 258.308C977.265 207.756 1103.95 210.768 1141.89 276.511C1162.6 312.401 1153.9 361.86 1122.04 417.054C1245.85 393.666 1344.57 411.721 1381.08 474.99C1443.95 583.929 1298.56 785.657 1056.36 925.563Z";

/**
 * Figma: "Decoration" (18432:65859), drawn for a 1152 by 692 card. Phones have
 * their own drawing for a 390 by 396 card, a flatter turn of the same shape.
 */
export default function QuoteDecor({ className = "" }: { className?: string }) {
  return (
    <>
      <svg
        viewBox="0 0 390 396"
        preserveAspectRatio="xMinYMin slice"
        fill="currentColor"
        aria-hidden="true"
        className={`${className} size-full md:hidden`}
      >
        <path
          d={PETALS}
          transform="matrix(0.4504 0.0084 -0.0492 0.4146 -115.3 -26.4)"
        />
      </svg>
      <svg
        viewBox="0 0 1152 692"
        preserveAspectRatio="xMinYMin slice"
        fill="currentColor"
        overflow="visible"
        aria-hidden="true"
        className={`${className} hidden size-full md:block lg:h-[692px] lg:w-[1152px] lg:max-w-none`}
      >
        <path d={PETALS} transform="translate(-70.24 -189.39)" />
      </svg>
    </>
  );
}
