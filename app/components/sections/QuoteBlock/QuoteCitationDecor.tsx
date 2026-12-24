/** The three petals behind a cited quote, drawn for a 1152 by 596 card. */
export default function QuoteCitationDecor({
  className = "",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 1152 596"
      preserveAspectRatio="xMidYMid slice"
      fill="currentColor"
      aria-hidden="true"
      className={`${className} md:-left-[71px] md:h-[596px] md:w-[1152px] md:max-w-none lg:left-0 lg:size-full`}
    >
      <ellipse
        cx="293"
        cy="122"
        rx="454"
        ry="187"
        transform="rotate(-35 293 122)"
      />
      <ellipse
        cx="547"
        cy="361"
        rx="467"
        ry="200"
        transform="rotate(-38 547 361)"
      />
      <ellipse
        cx="755"
        cy="544"
        rx="492"
        ry="225"
        transform="rotate(-32 755 544)"
      />
    </svg>
  );
}
