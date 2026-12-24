"use client";

/**
 * Figma: "Overlay / Modal / Card" (24973:1852)
 *
 * Title block and scrolling body of a dialog. The only place that sets a
 * dialog's side space, so nothing inside it adds its own.
 */

import { memo } from "react";
import { CreateModalBodyView } from "./CreateModalBody.view";
import { useMoreBelow } from "./useMoreBelow";
import type { CreateModalBodyProps } from "./CreateModalBody.types";

const CreateModalBodyContainer = memo<CreateModalBodyProps>((props) => {
  const { endRef, hasMore, scrolls } = useMoreBelow();

  return (
    <CreateModalBodyView
      {...props}
      hasMore={hasMore}
      scrolls={scrolls}
      endRef={endRef}
    />
  );
});

CreateModalBodyContainer.displayName = "CreateModalBody";

export default CreateModalBodyContainer;
