"use client";

/**
 * Figma: "Card / No Rules" (25032:50447)
 * https://www.figma.com/design/agv0VBLiBlcnSAaiAORgPR/Community-Rule-System?node-id=25032-50447
 */
import { memo } from "react";
import { NoRulesView } from "./NoRules.view";
import type { NoRulesProps } from "./NoRules.types";

const NoRulesContainer = memo<NoRulesProps>((props) => {
  return <NoRulesView {...props} />;
});

NoRulesContainer.displayName = "NoRules";

export default NoRulesContainer;
