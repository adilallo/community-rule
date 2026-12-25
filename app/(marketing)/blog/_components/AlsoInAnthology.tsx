import { getBlogPostBySlug } from "../../../../lib/content";
import {
  ZINE_NUMBERS,
  zinePdfHref,
  zineSlug,
  type ZineNumber,
} from "../../../../lib/zines";
import messages from "../../../../messages/en/index";
import ZineLink from "./ZineLink";

/** The other zines that are on. */
export default function AlsoInAnthology({ number }: { number: ZineNumber }) {
  const others = ZINE_NUMBERS.filter(
    (other) => other !== number && zinePdfHref(other),
  );

  return (
    <>
      <h3>{messages.pages.blogPost.alsoInAnthology}</h3>
      <ul>
        {others.map((other) => (
          <li key={other}>
            <ZineLink number={other}>
              {other} {getBlogPostBySlug(zineSlug(other))?.frontmatter.title}
            </ZineLink>
          </li>
        ))}
      </ul>
    </>
  );
}
