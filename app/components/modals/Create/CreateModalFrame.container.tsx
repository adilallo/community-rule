"use client";

/**
 * Figma: "Overlay / Modal / Card" (24973:1852)
 *
 * Portal, scrim and dialog box shared by every dialog. Children are the
 * header, body and footer, stacked in a flex column.
 */

import { memo, useCallback, useLayoutEffect, useRef } from "react";
import { DOUBLE_TAP_MS } from "../../../../lib/motion";
import { useVisualViewportHeight } from "../../../hooks";
import { CreateModalFrameView } from "./CreateModalFrame.view";
import { useHeldHeight } from "./dialogHeight";
import type { CreateModalFrameProps } from "./CreateModalFrame.types";

const CreateModalFrameContainer = memo<CreateModalFrameProps>((props) => {
  const viewport = useVisualViewportHeight(props.isOpen);

  useHeldHeight(props.isOpen, props.dialogRef);

  const openedAt = useRef(0);
  useLayoutEffect(() => {
    if (props.isOpen) openedAt.current = performance.now();
  }, [props.isOpen]);
  const isJustOpened = useCallback(
    () => performance.now() - openedAt.current < DOUBLE_TAP_MS,
    [],
  );

  return (
    <CreateModalFrameView
      {...props}
      isJustOpened={isJustOpened}
      viewportHeight={viewport?.height}
      viewportOffsetTop={viewport?.offsetTop}
    />
  );
});

CreateModalFrameContainer.displayName = "CreateModalFrame";

export default CreateModalFrameContainer;
