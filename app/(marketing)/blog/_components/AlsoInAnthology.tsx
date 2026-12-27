import { getBlogPostBySlug } from "../../../../lib/content";
import { ZINE_NUMBERS, zineSlug, type ZineNumber } from "../../../../lib/zines";
import messages from "../../../../messages/en/index";
import ZineLink from "./ZineLink";

/** Every zine but this one. */
export default function AlsoInAnthology({
  number,
  headingClassName,
  listClassName,
  numberClassName,
}: {
  number: ZineNumber;
  headingClassName?: string;
  listClassName?: string;
  numberClassName?: string;
}) {
  const others = ZINE_NUMBERS.filter((other) => other !== number);

  return (
    <>
      <h3 className={headingClassName}>
        {messages.pages.blogPost.alsoInAnthology}
      </h3>
      <ul className={listClassName}>
        {others.map((other) => (
          <li key={other}>
            <ZineLink number={other}>
              <span className={numberClassName}>{other}</span>{" "}
              {getBlogPostBySlug(zineSlug(other))?.frontmatter.title}
            </ZineLink>
          </li>
        ))}
      </ul>
    </>
  );
}
