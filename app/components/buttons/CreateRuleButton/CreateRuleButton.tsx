"use client";

import { memo, type ComponentProps } from "react";
import { useCreateRuleLink } from "../../../hooks/useCreateRuleLink";
import Button from "../Button";

type CreateRuleButtonProps = Omit<ComponentProps<typeof Button>, "onClick">;

/**
 * A **Create rule** button for a page that has no container of its own. It
 * asks before a draft is deleted. `href` only serves until the page's scripts
 * run.
 */
const CreateRuleButton = memo<CreateRuleButtonProps>((props) => {
  const { createRuleLink, draftQuestion } = useCreateRuleLink();
  return (
    <>
      <Button {...createRuleLink} {...props} />
      {draftQuestion}
    </>
  );
});

CreateRuleButton.displayName = "CreateRuleButton";

export default CreateRuleButton;
