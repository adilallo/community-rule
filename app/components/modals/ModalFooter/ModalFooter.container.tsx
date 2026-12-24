"use client";

/**
 * Figma: "Utility / ModalFooter" (22078:587758)
 * The one button row of every dialog. Place it straight after
 * `CreateModalBody`, which tells it when to draw the line above the buttons.
 */

import { memo, useEffect, useId } from "react";
import { useTranslation } from "../../../contexts/MessagesContext";
import { ModalFooterView } from "./ModalFooter.view";
import type { ModalFooterProps } from "./ModalFooter.types";

const ModalFooterContainer = memo<ModalFooterProps>((props) => {
  const t = useTranslation("common");
  const resolvedBackText = props.backButtonText ?? t("buttons.back");
  const resolvedCancelText = props.cancelButtonText ?? t("buttons.cancel");
  const resolvedNextText = props.nextButtonText ?? t("buttons.next");
  const resolvedRemoveText = props.removeButtonText ?? t("buttons.remove");
  const resolvedChangedMessage =
    props.changedMessage ?? t("dialogs.changesCanBeSaved");
  const errorId = useId();
  const mainButtonId = useId();

  // A focused button that turns off while it works drops focus to the page.
  useEffect(() => {
    if (props.error && document.activeElement === document.body) {
      document.getElementById(mainButtonId)?.focus();
    }
  }, [mainButtonId, props.error]);

  return (
    <ModalFooterView
      {...props}
      errorId={errorId}
      mainButtonId={mainButtonId}
      backButtonText={resolvedBackText}
      cancelButtonText={resolvedCancelText}
      nextButtonText={resolvedNextText}
      removeButtonText={resolvedRemoveText}
      changedMessage={resolvedChangedMessage}
    />
  );
});

ModalFooterContainer.displayName = "ModalFooter";

export default ModalFooterContainer;
