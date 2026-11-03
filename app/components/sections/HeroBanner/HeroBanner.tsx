/**
 * Figma: "Sections / Hero" (see registry)
 */

import { memo } from "react";
import Image from "next/image";
import ContentLockup from "../../type/ContentLockup";
import HeroDecor from "./HeroDecor";
import { ASSETS, getAssetPath } from "../../../../lib/assetUtils";

/**
 * Intrinsic dimensions of `public/assets/marketing/hero-image.png` (2560×1600,
 * 16:10). Passed to `next/image` to reserve aspect ratio + drive responsive
 * srcset generation. Actual rendered size is governed by `sizes`.
 */
const HERO_IMAGE_WIDTH = 2560;
const HERO_IMAGE_HEIGHT = 1600;

interface HeroBannerProps {
  title?: string;
  subtitle?: string;
  description?: string;
  ctaText?: string;
  ctaHref?: string;
  imageAlt?: string;
}

const HeroBanner = memo<HeroBannerProps>(
  ({
    title,
    subtitle,
    description,
    ctaText,
    ctaHref,
    imageAlt = "Hero illustration",
  }) => {
    return (
      <section className="bg-transparent px-[var(--space-200)] sm:px-[var(--space-250)] md:px-[var(--space-400)] lg:px-[var(--space-600)] xl:px-[var(--space-1200)]">
        <div className="flex flex-col gap-[var(--space-250)]">
          {/* Frame container for content */}
          <div className="bg-[var(--color-surface-invert-brand-primary)] p-[var(--space-300)] sm:p-[var(--space-400)] md:p-[var(--space-1800)] lg:py-[var(--space-2400)] lg:px-[var(--space-1800)] rounded-tl-none rounded-tr-[var(--radius-400)] rounded-br-[var(--radius-400)] rounded-bl-[var(--radius-400)] flex flex-col gap-[var(--space-600)] sm:gap-[var(--space-600)] md:flex-row md:gap-[var(--space-1200)] relative overflow-hidden">
            {/* DECORATIONS (behind content) */}
            <HeroDecor
              className="pointer-events-none absolute z-0
                        left-0 top-0
                        translate-x-[-72px] translate-y-[26px] sm:translate-x-[-78px] sm:translate-y-[24px] md:translate-x-[-86px] md:translate-y-[16px] lg:translate-x-[-88px] lg:translate-y-[16px]
                        w-[1540px] h-[645px] scale-[1.04]"
            />

            {/* Content lockup - Large variant */}
            <div className="md:flex-1">
              <ContentLockup
                title={title}
                subtitle={subtitle}
                description={description}
                ctaText={ctaText}
                ctaHref={ctaHref}
                buttonClassName="shrink-0 whitespace-nowrap min-w-[280px]"
              />
            </div>

            {/* Hero Image Container */}
            <div className="relative z-10 flex w-full items-center justify-center overflow-hidden rounded-[8px] aspect-[16/10] md:flex-1">
              <Image
                src={getAssetPath(ASSETS.HERO_IMAGE)}
                alt={imageAlt}
                width={HERO_IMAGE_WIDTH}
                height={HERO_IMAGE_HEIGHT}
                priority
                sizes="(min-width: 768px) 50vw, 100vw"
                className="size-full object-contain"
              />
            </div>
          </div>
        </div>
      </section>
    );
  },
);

HeroBanner.displayName = "HeroBanner";

export default HeroBanner;
