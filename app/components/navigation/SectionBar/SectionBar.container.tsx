"use client";

/**
 * Figma: "The section name opens a menu, choice A" (28771:579938). Place it
 * just before the first section, in a parent that ends with the last one: it
 * sticks for as long as that parent is on screen.
 */
import { memo, useRef } from "react";
import { useTranslation } from "../../../contexts/MessagesContext";
import { useCurrentSection } from "../../../hooks";
import { SectionBarView } from "./SectionBar.view";
import type { SectionBarProps } from "./SectionBar.types";

const SectionBarContainer = memo<SectionBarProps>(
  ({ sections, align = "page", palette = "default" }) => {
    const t = useTranslation("navigation");
    const boxRef = useRef<HTMLDivElement>(null);
    const currentId = useCurrentSection(boxRef, sections);

    if (sections.length === 0) return null;

    return (
      <SectionBarView
        sections={sections}
        align={align}
        palette={palette}
        navLabel={t("sections")}
        currentId={currentId}
        boxRef={boxRef}
      />
    );
  },
);

SectionBarContainer.displayName = "SectionBar";

export default SectionBarContainer;
