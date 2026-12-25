"use client";

import { memo } from "react";
import Image from "next/image";
import type { LogoWallViewProps } from "./LogoWall.types";

function LogoWallView({ displayLogos, className }: LogoWallViewProps) {
  return (
    <section
      className={`bg-[var(--color-surface-default-primary)] page-container py-[var(--space-800)] lg:py-[var(--space-1200)] xl:py-[var(--space-1800)] ${className}`}
      data-figma-node="18483-18425"
    >
      <div className="w-full opacity-60">
        <div className="grid w-full grid-cols-2 items-center gap-[38.4px] sm:grid-cols-3 md:flex md:justify-between md:gap-[var(--space-400)] lg:gap-[var(--space-1200)]">
          {displayLogos.map((logo, index) => (
            <div
              key={logo.alt || index}
              className={`flex min-w-0 items-center justify-center md:shrink-0 ${logo.order ?? ""}`}
            >
              <Image
                src={logo.src}
                alt={logo.alt}
                className={`${logo.size || "h-8"} w-auto max-w-full object-contain`}
                priority={index < 2}
                unoptimized
                width={0}
                height={0}
                sizes="100vw"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

LogoWallView.displayName = "LogoWallView";

export default memo(LogoWallView);
