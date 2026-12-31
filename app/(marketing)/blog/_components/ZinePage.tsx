import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import { articleMetadata } from "../../../../lib/articleMetadata";
import { getBlogPostBySlug, type BlogPost } from "../../../../lib/content";
import { getRequestSiteOrigin } from "../../../../lib/requestSiteOrigin";
import { ZINES_TO_PRINT, zineSlug, type ZineId } from "../../../../lib/zines";
import ArticleClosing from "./ArticleClosing";
import ArticleStructuredData from "./ArticleStructuredData";
import PrintZine from "./PrintZine";
import WriteItDown from "./WriteItDown";

function zinePost(number: ZineId): BlogPost {
  const slug = zineSlug(number);
  const post = getBlogPostBySlug(slug);
  if (!post) throw new Error(`content/blog/${slug}.md is missing`);
  return post;
}

export function zineMetadata(number: ZineId): Metadata {
  return articleMetadata(zinePost(number));
}

/**
 * What every zine shares: its paper color, the print links if it has a PDF, and
 * the end of an article. `children` is the zine itself, with the page's one h1.
 */
export default async function ZinePage({
  number,
  className = "",
  children,
}: {
  number: ZineId;
  /** The zine's typefaces, loaded by its own page so no other page has them. */
  className?: string;
  children: ReactNode;
}) {
  const post = zinePost(number);
  const canPrint = ZINES_TO_PRINT.includes(number);

  return (
    <>
      <ArticleStructuredData
        post={post}
        origin={await getRequestSiteOrigin()}
      />

      <div
        className="relative min-h-screen overflow-x-clip bg-[var(--section-surface)]"
        style={
          {
            "--section-surface": post.frontmatter.background?.color,
          } as CSSProperties
        }
      >
        {canPrint && <PrintZine number={number} />}
        {/* 20em wide at every width, and narrower once a reader enlarges only the
            text: the `large-text` variant in `tailwind.css` asks for that. */}
        <div className="@container">
          <div className="@container/text text-[5cqw]">
            {/* `--px` is one pixel of the zine's frame, so its lettering shrinks
                with a page narrower than the frame. Safari keeps the height of an
                `auto` row when a narrower window gives a written answer more lines,
                and the answer then lies on the next one. A zine with rules for
                larger text also sets `large-text:[--spacing:4px]`: Firefox enlarges
                `rem` margins with the text, which would take a phone's words the
                room. */}
            <article
              className={`@container relative w-full overflow-x-clip [&_:has(textarea)]:auto-rows-max [--px:min(1px,calc(100cqw/390))] lg:[--px:min(1px,calc(100cqw/1280))] ${className}`}
            >
              {children}
            </article>
          </div>
        </div>
        {canPrint && <PrintZine number={number} end />}
        <WriteItDown
          palette="inverse"
          className={`md:pb-[var(--space-200)] ${canPrint ? "" : "mt-[var(--space-1000)] lg:mt-[80px]"}`}
        />
        <ArticleClosing post={post} />
      </div>
    </>
  );
}
