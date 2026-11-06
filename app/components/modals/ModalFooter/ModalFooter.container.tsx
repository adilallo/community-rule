"use client";

import { memo } from "react";
import { useTranslation } from "../../../contexts/MessagesContext";
import { ModalFooterView } from "./ModalFooter.view";
import type { ModalFooterProps } from "./ModalFooter.types";

/**
 * Figma: "Utility / ModalFooter". Lives under `modals/` with other composed modal chrome.
 * Sticky modal footer slot used by the create-flow + login modals to host
 * primary/secondary actions.
 */
const ModalFooterContainer = memo<ModalFooterProps>((props) => {
  const t = useTranslation("common");
  const resolvedBackText = props.backButtonText ?? t("buttons.back");
  const resolvedCancelText = props.cancelButtonText ?? t("buttons.cancel");
  const resolvedNextText = props.nextButtonText ?? t("buttons.next");
  const resolvedRemoveText = props.removeButtonText ?? t("buttons.remove");

  return (
    <ModalFooterView
      {...props}
      backButtonText={resolvedBackText}
      cancelButtonText={resolvedCancelText}
      nextButtonText={resolvedNextText}
      removeButtonText={resolvedRemoveText}
    />
  );
});

ModalFooterContainer.displayName = "ModalFooter";

export default ModalFooterContainer;
