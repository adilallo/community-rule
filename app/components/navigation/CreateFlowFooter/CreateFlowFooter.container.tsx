"use client";

import { memo } from "react";
import { useTranslation } from "../../../contexts/MessagesContext";
import { CreateFlowFooterView } from "./CreateFlowFooter.view";
import { useFooterLine } from "./useFooterLine";
import type { CreateFlowFooterProps } from "./CreateFlowFooter.types";

/**
 * Figma: "Navigation / Create Flow Footer" (17810:12912). Sticky footer for the
 * create flow with a back action, optional secondary button, and progress bar.
 */
const CreateFlowFooterContainer = memo<CreateFlowFooterProps>(
  ({
    secondButton,
    message,
    shortMessage,
    messageId,
    hasProgressBar = true,
    proportionBarProgress,
    onBackClick,
    backLabel,
    backDisabled = false,
    isBackReadable = false,
    smallBackOnPhones = false,
    className = "",
    footerAriaLabel,
  }) => {
    const t = useTranslation("controlsChrome");
    const tCommon = useTranslation("common");
    // The bar is somewhere else on every step.
    const { line, leavingLine } = useFooterLine(
      message,
      shortMessage,
      `${proportionBarProgress}`,
    );

    return (
      <CreateFlowFooterView
        secondButton={secondButton}
        line={line}
        leavingLine={leavingLine}
        messageId={messageId}
        hasProgressBar={hasProgressBar}
        proportionBarProgress={proportionBarProgress}
        onBackClick={onBackClick}
        backDisabled={backDisabled}
        isBackReadable={isBackReadable}
        smallBackOnPhones={smallBackOnPhones}
        className={className}
        backLabel={backLabel ?? tCommon("buttons.back")}
        footerAriaLabel={footerAriaLabel ?? t("createFlowFooterAriaLabel")}
      />
    );
  },
);

CreateFlowFooterContainer.displayName = "CreateFlowFooter";

export default CreateFlowFooterContainer;
