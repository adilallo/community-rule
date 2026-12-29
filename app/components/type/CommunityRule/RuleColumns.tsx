import type { ReactNode } from "react";
import { communityPossessive } from "../../../../lib/create/ruleInviteCardMeta";
import HeaderLockup from "../HeaderLockup";
import CommunityRule, { type CommunityRuleSection } from "./index";
import { RuleDocumentScrollRegion } from "./RuleDocumentScrollRegion";

/**
 * Figma: Completed CR, use case demos (21995:40092, phone 21995:39476) and the
 * team's Rule (26102:99663, phone 26102:105002). Title on the left, the Rule on
 * the right, under each other below `lg`.
 *
 * In a frame as tall as the window, title and Rule scroll together below `lg`
 * and only the Rule scrolls from `lg`. With `hasPageScroll` the page does.
 */
export function RuleColumns({
  title,
  titleId,
  description,
  logo,
  agreement,
  sections,
  hasPageScroll = false,
  className = "",
}: {
  title: string;
  titleId?: string;
  description?: string;
  logo?: ReactNode;
  /** Stands under the description. */
  agreement?: ReactNode;
  sections: CommunityRuleSection[];
  hasPageScroll?: boolean;
  className?: string;
}) {
  const rule = <CommunityRule sections={sections} hasSectionMenu />;

  return (
    <div
      className={`page-container flex flex-1 flex-col gap-[var(--space-800)] pb-[var(--space-800)] lg:grid lg:grid-cols-2 lg:gap-[var(--space-600)] ${
        hasPageScroll
          ? "lg:items-start lg:py-[var(--space-1000)]"
          : "tall:min-h-0 tall:overflow-y-auto tall:overscroll-y-contain lg:py-0 tall:lg:overflow-hidden"
      } ${className}`.trimEnd()}
    >
      <div
        // The scroll box has no padding of its own at the top: the section bar would
        // stop below it.
        className={`title-column flex min-w-0 shrink-0 flex-col gap-[var(--space-600)] pt-[var(--space-800)] lg:pt-0 ${
          hasPageScroll
            ? // A sticky box needs the Rule's color itself, or the logo has none to blend with.
              "bg-[var(--section-surface)] tall:lg:sticky tall:lg:top-[var(--space-1000)]"
            : "lg:justify-center lg:pb-[72px]"
        }`}
      >
        {logo}
        <HeaderLockup
          title={title}
          titleId={titleId}
          description={description}
          size="M"
          palette="inverse"
          className="md:lockup-l gap-[var(--space-300)]! [&>h1]:text-balance [&>p]:measure-large [&>p]:text-medium-paragraph!"
        />
        {agreement}
      </div>
      {hasPageScroll ? (
        <div className="min-w-0">{rule}</div>
      ) : (
        <RuleDocumentScrollRegion
          label={`${communityPossessive(title)} Rule`}
          // The side padding keeps the open section menu inside the scroll box, which cuts at its edge.
          className="scrollbar-hide relative flex min-w-0 shrink-0 flex-col lg:-mx-[var(--space-400)] lg:px-[var(--space-400)] tall:lg:min-h-0 tall:lg:overflow-x-hidden tall:lg:overflow-y-auto"
        >
          <div
            className="pointer-events-none sticky top-0 z-10 hidden h-4 shrink-0 bg-[var(--section-surface)] [mask-image:linear-gradient(rgb(0_0_0/55%),rgb(0_0_0/20%)_50%,transparent)] tall:lg:block"
            aria-hidden
          />
          <div className="w-full min-w-0 lg:pb-[var(--space-2400)]">{rule}</div>
        </RuleDocumentScrollRegion>
      )}
    </div>
  );
}
