import Link from "../../../components/navigation/Link";
import { zinePdfHref, type ZineNumber } from "../../../../lib/zines";
import messages from "../../../../messages/en/index";

const { label, ariaLabel } = messages.pages.blogPost.printZine;

/**
 * Figma: "Print this zine" (26676:554).
 */
export default function PrintZine({ number }: { number: ZineNumber }) {
  const href = zinePdfHref(number);
  if (!href) return null;

  return (
    <div className="page-container relative z-10 py-[var(--space-600)]">
      <Link
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        prefetch={false}
        variant="paragraph"
        aria-label={ariaLabel}
      >
        {label}
      </Link>
    </div>
  );
}
