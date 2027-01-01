import Button from "../../app/components/buttons/Button";
import ModalHeader from "../../app/components/modals/ModalHeader";
import cardDialog from "../../messages/en/create/customRule/cardDialog.json";

export default {
  title: "Components/Modals/ModalHeader",
  component: ModalHeader,
  parameters: {
    layout: "fullscreen",
  },
  argTypes: {
    showCloseButton: {
      control: "boolean",
      description: "Whether to render the close button on the left",
    },
    showMoreOptionsButton: {
      control: "boolean",
      description: "Whether to render the more-options button on the right",
    },
    onClose: { action: "close-clicked" },
    onMoreOptions: { action: "more-options-clicked" },
  },
};

export const Default = {
  args: {
    showCloseButton: true,
    showMoreOptionsButton: true,
  },
};

export const CloseOnly = {
  args: {
    showCloseButton: true,
    showMoreOptionsButton: false,
  },
};

export const WithAction = {
  args: {
    showCloseButton: true,
    showMoreOptionsButton: false,
    action: (
      <Button
        buttonType="ghost"
        size="medium"
        className="-mr-[var(--space-300)]"
      >
        {cardDialog.edit}
      </Button>
    ),
  },
};

export const MoreOptionsOnly = {
  args: {
    showCloseButton: false,
    showMoreOptionsButton: true,
  },
};
