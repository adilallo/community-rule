"use client";

/**
 * Figma: "Sections / RelatedArticles" (22112-872308)
 */

import { memo, useMemo, useCallback } from "react";
import { useMessages } from "../../../contexts/MessagesContext";
import { RelatedArticlesView } from "./RelatedArticles.view";
import type { RelatedArticlesProps } from "./RelatedArticles.types";

const TRACK_STYLE: React.CSSProperties = {
  transform: "none",
  scrollBehavior: "smooth",
};

const getProgressStyle = (): React.CSSProperties => ({ width: "0%" });

const RelatedArticlesContainer = memo<RelatedArticlesProps>(
  ({
    relatedPosts,
    currentPostSlug,
    slugOrder = [],
    variant = "default",
    headingSurface = "onDark",
    heading,
  }) => {
    const messages = useMessages();
    const isUseCases = variant === "useCases";
    // Memoize filtered posts to prevent unnecessary re-computations
    const filteredPosts = useMemo(
      () => relatedPosts.filter((post) => post.slug !== currentPostSlug),
      [relatedPosts, currentPostSlug],
    );

    // Memoize the mouse down handler to prevent unnecessary re-renders
    const handleMouseDown = useCallback(
      (e: React.MouseEvent<HTMLDivElement>) => {
        const slider = e.currentTarget;
        const startX = e.pageX - slider.offsetLeft;
        const scrollLeft = slider.scrollLeft;

        const handleMouseMove = (e: MouseEvent) => {
          const x = e.pageX - slider.offsetLeft;
          const walk = (x - startX) * 2;
          slider.scrollLeft = scrollLeft - walk;
        };

        const handleMouseUp = () => {
          document.removeEventListener("mousemove", handleMouseMove);
          document.removeEventListener("mouseup", handleMouseUp);
        };

        document.addEventListener("mousemove", handleMouseMove);
        document.addEventListener("mouseup", handleMouseUp);
      },
      [],
    );

    const useCasesHeadingLines = isUseCases
      ? messages.pages.useCases.relatedArticles.title
      : undefined;

    return (
      <RelatedArticlesView
        filteredPosts={filteredPosts}
        slugOrder={slugOrder}
        // The view draws its position bars only when this is true. They counted
        // down to the next automatic move, and the row no longer moves by itself.
        isMobile={false}
        manualScroll
        transformStyle={TRACK_STYLE}
        getProgressStyle={getProgressStyle}
        onMouseDown={handleMouseDown}
        variant={variant}
        headingSurface={headingSurface}
        heading={heading}
        useCasesHeadingLines={useCasesHeadingLines}
      />
    );
  },
);

RelatedArticlesContainer.displayName = "RelatedArticles";

export default RelatedArticlesContainer;
