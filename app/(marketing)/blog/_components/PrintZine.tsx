import Link from "../../../components/navigation/Link";
import { zinePages, zinePdfHref, type ZineNumber } from "../../../../lib/zines";
import messages from "../../../../messages/en/index";

const { label, ariaLabel, pages, fold } = messages.pages.blogPost.printZine;

/**
 * Figma: "Print this zine" (26676:554). `end` is the one after the zine, which
 * also says how to fold it.
 */
export default function PrintZine({
  number,
  end = false,
}: {
  number: ZineNumber;
  end?: boolean;
}) {
  const href = zinePdfHref(number);
  if (!href) return null;

  const pageCount = zinePages(number);
  const paper = pages
    .replace("{pages}", String(pageCount))
    .replace("{sheets}", String(pageCount / 4));

  const link = (
    <Link
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      prefetch={false}
      variant="paragraph"
      className="[--link-line:24px] [--link-text:18px] [--link-weight:500]"
      aria-label={ariaLabel}
    >
      {label}
    </Link>
  );

  if (!end) {
    return (
      <div className="page-container relative z-10 flex flex-col items-start gap-x-[var(--space-600)] gap-y-[18px] pt-[22px] pb-[var(--space-300)] text-small-paragraph text-[var(--color-content-invert-primary)] md:flex-row md:items-center md:py-[26px]">
        {link}
        <p>{paper}</p>
      </div>
    );
  }

  return (
    <div className="page-container relative z-10 mt-[var(--space-1000)] text-small-paragraph text-[var(--color-content-invert-primary)] lg:mt-[80px]">
      <div className="page-measure border-t border-[var(--color-border-default-primary)] pt-[34px] pb-[var(--space-800)] md:pt-[42px] md:pb-[var(--space-1200)]">
        {link}
        <p className="mt-[18px]">{paper}</p>
        <p className="mt-[var(--space-200)]">{fold}</p>
      </div>
    </div>
  );
}
