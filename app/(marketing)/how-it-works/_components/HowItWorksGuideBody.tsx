import type { ReactNode } from "react";
import { EmphasizedText } from "../../../components/type/EmphasizedText";
import Link from "next/link";
import Button from "../../../components/buttons/Button";
import {
  getAssetPath,
  howItWorksFigureAssetPath,
} from "../../../../lib/assetUtils";
import {
  asHowItWorksGuideBlock,
  formatHowItWorksByline,
  howItWorksReadMinutes,
  howItWorksWikiMarkdown,
  type HowItWorksGuideBlock,
} from "../../../../lib/howItWorksGuide";
import type howItWorksPage from "../../../../messages/en/pages/howItWorks.json";
import HowItWorksShareRow from "./HowItWorksShareRow";
import HowItWorksTeamRule from "./HowItWorksTeamRule";

type HowItWorksMessages = typeof howItWorksPage;

const INLINE_LINK = /\[([^\]]+)\]\(([^)]+)\)/g;
const LINK_CLASS = "underline decoration-solid underline-offset-2";
const ARTICLE_COLUMN_CLASS =
  "mx-auto flex w-full flex-col gap-[var(--space-800)] text-[var(--color-content-default-primary)] text-medium-paragraph sm:max-w-[390px] sm:text-large-paragraph md:max-w-[472px] lg:max-w-[700px] lg:text-x-large-paragraph xl:max-w-none xl:text-xx-large-paragraph";

function isSafeHref(href: string): boolean {
  return (
    href.startsWith("#") ||
    (href.startsWith("/") && !href.startsWith("//")) ||
    href.startsWith("https://") ||
    href.startsWith("http://") ||
    href.startsWith("mailto:")
  );
}

function GuideEmphasis({
  text,
  lang,
}: {
  text: string;
  lang?: string;
}) {
  const parts = text.split(/(\*[^*]+\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <EmphasizedText key={index} lang={lang}>
          {part.slice(1, -1)}
        </EmphasizedText>
      );
    }
    return part;
  });
}

function GuideInlineText({ text, lang }: { text: string; lang?: string }) {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let key = 0;

  for (const match of text.matchAll(INLINE_LINK)) {
    const matchIndex = match.index ?? 0;
    if (matchIndex > lastIndex) {
      nodes.push(
        <GuideEmphasis
          key={`em-${key}`}
          text={text.slice(lastIndex, matchIndex)}
          lang={lang}
        />,
      );
      key += 1;
    }

    const label = match[1];
    const href = match[2];
    if (isSafeHref(href)) {
      const isInternal = href.startsWith("/") && !href.startsWith("//");
      nodes.push(
        isInternal ? (
          <Link key={key} href={href} className={LINK_CLASS}>
            {label}
          </Link>
        ) : (
          <a key={key} href={href} className={LINK_CLASS}>
            {label}
          </a>
        ),
      );
      key += 1;
    } else {
      nodes.push(label);
    }

    lastIndex = matchIndex + match[0].length;
  }

  if (lastIndex < text.length) {
    nodes.push(
      <GuideEmphasis
        key={`em-${key}`}
        text={text.slice(lastIndex)}
        lang={lang}
      />,
    );
  }

  return nodes;
}

function GuideParagraph({
  lead,
  text,
}: {
  lead?: string;
  text: string;
}) {
  return (
    <p>
      {lead ? <strong>{lead} </strong> : null}
      <GuideInlineText text={text} />
    </p>
  );
}

function FlowFigure({
  src,
  caption,
}: {
  src: string;
  caption: string;
}) {
  return (
    <figure className="flex w-full flex-col gap-[var(--space-300)]">
      <div className="overflow-clip rounded-[var(--radius-400)] border border-[color-mix(in_srgb,var(--color-content-default-primary)_30%,transparent)]">
        {/* eslint-disable-next-line @next/next/no-img-element -- flow screen from Figma; one-sentence caption is the accessible name */}
        <img
          src={getAssetPath(howItWorksFigureAssetPath(src))}
          alt=""
          width={700}
          height={438}
          className="h-auto w-full"
        />
      </div>
      <figcaption className="text-small-paragraph sm:text-medium-paragraph lg:text-large-paragraph">
        {caption}
      </figcaption>
    </figure>
  );
}

function GuideBlockView({
  block,
  page,
  shareUrl,
}: {
  block: HowItWorksGuideBlock;
  page: HowItWorksMessages;
  shareUrl: string;
}) {
  if (block.type === "p") {
    return <GuideParagraph lead={block.lead} text={block.text} />;
  }
  if (block.type === "figure") {
    return <FlowFigure src={block.src} caption={block.caption} />;
  }
  if (block.type === "ruleFigure") {
    return <HowItWorksTeamRule page={page} />;
  }
  if (block.type === "shareRow") {
    const wikiMarkdown = howItWorksWikiMarkdown(
      page.banner.title,
      page.banner.description,
      shareUrl,
    );
    const mailtoHref = `mailto:?subject=${encodeURIComponent(page.banner.title)}&body=${encodeURIComponent(`${page.banner.title}\n${shareUrl}`)}`;
    return (
      <HowItWorksShareRow
        sendLabel={page.share.send}
        copyLabel={page.share.copyWiki}
        printLabel={page.share.print}
        copiedTitle={page.share.copiedTitle}
        copyFailedTitle={page.share.copyFailedTitle}
        mailtoHref={mailtoHref}
        wikiMarkdown={wikiMarkdown}
      />
    );
  }
  return null;
}

export default function HowItWorksGuideBody({
  page,
  shareUrl,
}: {
  page: HowItWorksMessages;
  shareUrl: string;
}) {
  const minutes = howItWorksReadMinutes(page);
  const byline = formatHowItWorksByline(page, minutes);

  return (
    <div className={ARTICLE_COLUMN_CLASS}>
      <div className="flex w-full flex-col gap-[var(--space-600)]">
        <p>
          {byline}
          <a href="#before-you-start" className={LINK_CLASS}>
            {page.byline.beforeYouStart}
          </a>
          {page.byline.end}
        </p>
        {page.intro.map((text) => (
          <GuideParagraph key={text} text={text} />
        ))}
      </div>

      {page.sections.map((section) => {
        const blocks = section.blocks.flatMap((block) => {
          const guideBlock = asHowItWorksGuideBlock(block);
          return guideBlock ? [guideBlock] : [];
        });
        const hasCopy = blocks.some((block) => block.type !== "shareRow");
        return (
          <section
            key={section.id}
            id={section.id}
            className="flex w-full flex-col gap-[var(--space-600)]"
          >
            {hasCopy ? (
              <h2 className="font-bricolage-grotesque text-large-heading">
                {section.heading}
              </h2>
            ) : null}
            {blocks.map((block, index) => (
              <GuideBlockView
                key={`${section.id}-${index}`}
                block={block}
                page={page}
                shareUrl={shareUrl}
              />
            ))}
          </section>
        );
      })}

      <div className="flex flex-wrap items-start gap-[var(--space-400)]">
        <Button
          buttonType="filled"
          palette="default"
          size="medium"
          href={page.closing.createRuleHref}
        >
          {page.closing.createRule}
        </Button>
        <Button
          buttonType="outline"
          palette="default"
          size="medium"
          href={page.closing.downloadKitHref}
        >
          {page.closing.downloadKit}
        </Button>
      </div>
    </div>
  );
}
