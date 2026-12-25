import CreateFlowFooter from "../../app/components/navigation/CreateFlowFooter";
import Button from "../../app/components/buttons/Button";

export default {
  title: "Components/Navigation/CreateFlowFooter",
  component: CreateFlowFooter,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "Footer component for the create rule flow with progress bar and buttons.",
      },
    },
  },
  argTypes: {
    hasProgressBar: {
      control: "boolean",
      description: "Whether to show the progress bar",
    },
    secondButton: {
      control: false,
      description:
        "The second button (typically Next) to display on the right side",
    },
    message: {
      control: "text",
      description: "A line beside the second button",
    },
    shortMessage: {
      control: "text",
      description: "Shorter words for below 640",
    },
  },
  args: { onBackClick: () => {} },
  tags: ["autodocs"],
};

export const Default = {
  args: {
    hasProgressBar: true,
    secondButton: (
      <Button buttonType="filled" palette="default" size="medium">
        Next
      </Button>
    ),
  },
};

export const WithoutProgressBar = {
  args: {
    hasProgressBar: false,
    secondButton: (
      <Button buttonType="filled" palette="default" size="medium">
        Next
      </Button>
    ),
  },
};

export const WithoutSecondButton = {
  args: {
    hasProgressBar: true,
    secondButton: undefined,
  },
};

export const WithMessage = {
  args: {
    hasProgressBar: true,
    message: "No agreement yet for meetings, records or passwords.",
    secondButton: (
      <Button buttonType="filled" palette="default" size="xsmall">
        Confirm
      </Button>
    ),
  },
};
