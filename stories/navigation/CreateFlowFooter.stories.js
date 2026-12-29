import CreateFlowFooter from "../../app/components/navigation/CreateFlowFooter";
import Button from "../../app/components/buttons/Button";
import { CREATE_FLOW_SMALL_FOOTER_BUTTON_CLASS } from "../../app/(app)/create/components/createFlowLayoutTokens";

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
    smallBackOnPhones: {
      control: "boolean",
      description: "Smaller words on Back below 640, at the same height",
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

export const TwoLongButtons = {
  args: {
    hasProgressBar: true,
    smallBackOnPhones: true,
    secondButton: (
      <div className="flex items-center gap-x-1 max-md:-ml-[var(--space-300)] min-[390px]:gap-x-3">
        <Button
          buttonType="ghost"
          palette="default"
          size="small"
          className={CREATE_FLOW_SMALL_FOOTER_BUTTON_CLASS}
        >
          Finish without inviting
        </Button>
        <Button
          buttonType="filled"
          palette="default"
          size="small"
          className={CREATE_FLOW_SMALL_FOOTER_BUTTON_CLASS}
        >
          Send invitations
        </Button>
      </div>
    ),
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
