"use client";

/**
 * Figma: "Overlay / Modal / Card" (24973:1852)
 *
 * Title block and scrolling body of a dialog. The only place that sets a
 * dialog's side space, so nothing inside it adds its own.
 */

import { memo, useState } from "react";
import { CreateModalBodyView } from "./CreateModalBody.view";
import { useMoreBelow } from "./useMoreBelow";
import type { CreateModalBodyProps } from "./CreateModalBody.types";

const CreateModalBodyContainer = memo<CreateModalBodyProps>((props) => {
  const { endRef, hasMore, scrolls } = useMoreBelow();
  const [shown, setShown] = useState({
    section: props.section,
    fadesIn: false,
  });
  if (shown.section !== props.section) {
    setShown({ section: props.section, fadesIn: true });
  }

  return (
    <CreateModalBodyView
      {...props}
      fadesIn={shown.fadesIn}
      hasMore={hasMore}
      scrolls={scrolls}
      endRef={endRef}
    />
  );
});

CreateModalBodyContainer.displayName = "CreateModalBody";

export default CreateModalBodyContainer;
