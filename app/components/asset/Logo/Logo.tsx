"use client";

import { Fragment, memo, type MouseEvent } from "react";
import Link from "next/link";
import { useTranslation } from "../../../contexts/MessagesContext";
import { getAssetPath, ASSETS } from "../../../../lib/assetUtils";

interface LogoProps {
  size?:
    | "default"
    | "footer"
    | "createFlow"
    | "createFlowTop"
    | "topNav";
  /**
   * Visual style: default (dark on light) or inverse (e.g. black/white on teal).
   * @default "default"
   */
  palette?: "default" | "inverse";
  /**
   * Whether to show the "CommunityRule" wordmark.
   * @default true
   */
  wordmark?: boolean;
  /**
   * Runs before the link opens Home, to close what lies over it.
   * `preventDefault()` keeps the page.
   */
  onClick?: (_event: MouseEvent<HTMLAnchorElement>) => void;
}

interface SizeConfig {
  containerHeight: string;
  gap: string;
  textSize: string;
  lineHeight: string;
  iconSize: string;
}

const Logo = memo<LogoProps>(
  ({ size = "default", palette = "default", wordmark = true, onClick }) => {
    const t = useTranslation("controlsChrome");

    // Figma: "Asset / Logo" (4002:6735) — 40×6×27 at 1x; nav/footer/create-flow
    // instances scale that lockup.
    const sizes: Record<string, SizeConfig> = {
      default: {
        containerHeight: "h-[var(--space-1000)]",
        gap: "gap-[var(--space-150)]",
        textSize: "text-[21.97px]",
        lineHeight: "leading-[27.05px]",
        iconSize: "w-[27px] h-[27px]",
      },
      footer: {
        containerHeight: "min-h-[41px] flex-wrap md:min-h-[56px] lg:min-h-[82px]",
        gap: "gap-[6.21px] md:gap-[8.49px] lg:gap-[12.43px]",
        textSize:
          "text-[22.75px] md:text-[31.08px] lg:text-[45.51px]",
        lineHeight:
          "leading-[28px] md:leading-[38.25px] lg:leading-[56.01px]",
        iconSize:
          "w-[27.96px] h-[27.96px] md:w-[38.18px] md:h-[38.18px] lg:w-[55.91px] lg:h-[55.91px]",
      },
      createFlow: {
        containerHeight: "h-[30px] md:h-[var(--space-1000)]",
        gap: "gap-[4.5px] md:gap-[var(--space-150)]",
        textSize: "text-[16.48px] md:text-[21.97px]",
        lineHeight: "leading-[20.28px] md:leading-[27.05px]",
        iconSize: "w-[20.25px] h-[20.25px] md:w-[27px] md:h-[27px]",
      },
      // Where larger text leaves no room for both, the mark takes the row and
      // the wordmark falls below it, out of sight.
      topNav: {
        containerHeight:
          "h-[14.2px] sm:h-[21.22px] md:h-[max(var(--space-800),1.25em)] md:flex-wrap-reverse md:content-end md:overflow-y-clip md:text-[17.76px] lg:h-[max(40.69px,1.25em)] lg:text-[22.2px] xl:h-[max(50.35px,1.25em)] xl:text-[27.47px]",
        gap: "gap-0 md:gap-[4.85px] lg:gap-[6.06px] xl:gap-[7.5px]",
        // The wordmark is 7.5em wide in its own font. The room is kept, and a
        // little for a wider stand-in, so the mark beside it does not move
        // while the font loads.
        textSize:
          "md:-me-[0.2em] md:min-w-[7.7em] md:text-[17.76px] lg:text-[22.2px] xl:text-[27.47px]",
        lineHeight: "md:leading-[0]",
        // The mark goes up as far as the line of the header's links lifts the
        // wordmark. Another size for those links needs other numbers here.
        iconSize:
          "w-[14.2px] h-[14.2px] sm:w-[14.33px] sm:h-[14.33px] md:w-[21.82px] md:h-full md:-translate-y-[1.6px] lg:w-[27.27px] lg:-translate-y-px xl:w-[33.75px] xl:-translate-y-[2.7px] object-contain",
      },
    };

    // The create flow header drops the wordmark on a phone to make room for its
    // buttons; nothing else changes.
    sizes.createFlowTop = sizes.createFlow;

    const config = sizes[size || "default"] || sizes.default;
    const isInverse = palette === "inverse";
    const textColorClass = isInverse
      ? "text-[var(--color-content-invert-primary)]"
      : "text-[var(--color-content-default-primary)]";
    const wordmarkVisibilityClass =
      size === "topNav" || size === "createFlowTop"
        ? wordmark
          ? size === "topNav"
            ? "hidden md:flex md:h-full md:items-center"
            : "hidden md:block"
          : "hidden"
        : wordmark
          ? ""
          : "hidden";

    return (
      <Link
        href="/"
        onClick={onClick}
        className={`group relative block w-fit max-w-full rounded-[var(--radius-200)] outline-none after:absolute after:left-1/2 after:top-1/2 after:size-full after:min-h-6 after:min-w-6 after:-translate-x-1/2 after:-translate-y-1/2 after:content-[''] ${
          isInverse
            ? "focus-visible:shadow-[var(--shadow-focus-invert)]"
            : "focus-visible:shadow-[var(--shadow-focus-default)]"
        }`}
        aria-label={t("logoAlt")}
      >
        <div
          className={`flex items-center ${config.containerHeight} ${
            wordmark ? config.gap : ""
          } cursor-pointer`}
        >
          {/* Logo Text - responsive visibility for topNav sizes */}
          <div
            className={`font-bricolage-grotesque ${textColorClass} ${config.textSize} ${config.lineHeight} font-normal tracking-[0px] motion-control group-hover:opacity-80 ${wordmarkVisibilityClass}`}
            aria-label={t("logoText")}
          >
            {size === "topNav" ? (
              // Browsers round the two fonts differently, so a fixed offset
              // cannot put the wordmark on the line of the header's links. The
              // empty text before it is in their size: it alone is centered,
              // and the wordmark stands on its line.
              <span className="before:font-sans before:text-[length:var(--text-label-xxs)] before:leading-[var(--text-label-xxs--line-height)] before:content-['\200b'] lg:before:text-[length:var(--text-label-m)] lg:before:leading-[var(--text-label-m--line-height)]">
                {t("logoText")}
              </span>
            ) : size === "footer" ? (
              // On a phone with enlarged text the name is wider than the
              // screen. It may only break between its two words.
              t("logoText")
                .split(/(?=[A-Z])/)
                .map((word, index) => (
                  <Fragment key={word}>
                    {index > 0 && <wbr />}
                    {word}
                  </Fragment>
                ))
            ) : (
              t("logoText")
            )}
          </div>

          {/* Vector Icon */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={getAssetPath(ASSETS.LOGO)}
            alt={t("logoAlt")}
            width={27}
            height={27}
            className={`forced-mark flex-shrink-0 ${config.iconSize} motion-control group-hover:opacity-80 ${
              isInverse ? "brightness-0" : ""
            }`}
            aria-hidden="true"
          />
        </div>
      </Link>
    );
  },
);

Logo.displayName = "Logo";

export default Logo;
