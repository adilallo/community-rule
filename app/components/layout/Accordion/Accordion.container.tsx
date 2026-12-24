"use client";

import { memo, useCallback, useId, useState } from "react";
import AccordionView from "./Accordion.view";
import type { AccordionProps } from "./Accordion.types";

/**
 * Figma: "Layout / Accordion" (21842-2813).
 */
const AccordionContainer = memo<AccordionProps>(
  ({
    title,
    subhead,
    children,
    size = "l",
    defaultOpen = false,
    className = "",
  }) => {
    const [isOpen, setIsOpen] = useState(defaultOpen);
    const panelId = useId();
    const buttonId = useId();

    const onToggle = useCallback(() => {
      setIsOpen((open) => !open);
    }, []);

    return (
      <AccordionView
        title={title}
        subhead={subhead}
        children={children}
        size={size}
        isOpen={isOpen}
        panelId={panelId}
        buttonId={buttonId}
        onToggle={onToggle}
        className={className}
      />
    );
  },
);

AccordionContainer.displayName = "Accordion";

export default AccordionContainer;
