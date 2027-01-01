"use client";

/**
 * Figma: "Overlay / Modal / Card" (24973:1852)
 *
 * Title block and scrolling body of a dialog. The only place that sets a
 * dialog's side space, so nothing inside it adds its own.
 */

import { memo } from "react";
import { CreateModalBodyView } from "./CreateModalBody.view";
import { useFadesIn } from "./useFadesIn";
import { useMoreBelow } from "./useMoreBelow";
import type { CreateModalBodyProps } from "./CreateModalBody.types";

const CreateModalBodyContainer = memo<CreateModalBodyProps>((props) => {
  const { endRef, hasMore, scrolls, titleScrolls } = useMoreBelow();
  const fadesIn = useFadesIn(props.section);

  return (
    <CreateModalBodyView
      {...props}
      fadesIn={fadesIn}
      hasMore={hasMore}
      scrolls={scrolls}
      titleScrolls={titleScrolls}
      endRef={endRef}
    />
  );
});

CreateModalBodyContainer.displayName = "CreateModalBody";

export default CreateModalBodyContainer;
