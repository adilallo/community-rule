"use client";

/**
 * Figma: "Overlay / Modal / Card" (24973:1852)
 *
 * Portal, scrim and dialog box shared by every dialog. Children are the
 * header, body and footer, stacked in a flex column.
 */

import { memo } from "react";
import { useVisualViewportHeight } from "../../../hooks";
import { CreateModalFrameView } from "./CreateModalFrame.view";
import type { CreateModalFrameProps } from "./CreateModalFrame.types";

const CreateModalFrameContainer = memo<CreateModalFrameProps>((props) => {
  const viewport = useVisualViewportHeight(props.isOpen);

  return (
    <CreateModalFrameView
      {...props}
      viewportHeight={viewport?.height}
      viewportOffsetTop={viewport?.offsetTop}
    />
  );
});

CreateModalFrameContainer.displayName = "CreateModalFrame";

export default CreateModalFrameContainer;
