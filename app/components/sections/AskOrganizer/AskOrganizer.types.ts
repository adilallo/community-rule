import type React from "react";
import type { AskOrganizerPaletteValue } from "../../../../lib/propNormalization";

export interface AskOrganizerProps {
  title?: string;
  subtitle?: string;
  description?: string;
  buttonText?: string;
  className?: string;
  buttonClassName?: string;
  /**
   * Figma `Palette`: `default` on black, `inverse` on a light page.
   * @default "default"
   */
  palette?: AskOrganizerPaletteValue;
  onContactClick?: (_data: {
    event: string;
    component: string;
    variant: string;
    buttonText: string;
    timestamp: string;
  }) => void;
}

export interface AskOrganizerViewProps {
  title?: string;
  subtitle?: string;
  description?: string;
  buttonText: string;
  ctaAriaLabel: string;
  className: string;
  buttonClassName: string;
  palette: AskOrganizerPaletteValue;
  labelledBy?: string;
  onContactClick: (
    _event: React.MouseEvent<HTMLButtonElement>,
  ) => void;
}
