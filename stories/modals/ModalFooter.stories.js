import ModalFooter from "../../app/components/modals/ModalFooter";
import askOrganizer from "../../messages/en/modals/askOrganizerInquiry.json";
import deleteAccount from "../../messages/en/modals/deleteAccount.json";
import profile from "../../messages/en/pages/profile.json";

export default {
  title: "Components/Modals/ModalFooter",
  component: ModalFooter,
  parameters: {
    layout: "fullscreen",
  },
  argTypes: {
    showBackButton: {
      control: "boolean",
      description: "Whether to render the back button on the left",
    },
    showRemoveButton: {
      control: "boolean",
      description:
        "Whether to render a danger Remove button in the left footer slot",
    },
    showNextButton: {
      control: "boolean",
      description: "Whether to render the next button on the right",
    },
    backButtonText: {
      control: "text",
      description: "Override text for the back button",
    },
    nextButtonText: {
      control: "text",
      description: "Override text for the next button",
    },
    nextButtonDisabled: {
      control: "boolean",
      description: "Whether the next button is disabled",
    },
    nextButtonLoading: {
      control: "boolean",
      description: "While the main button works. It ignores clicks",
    },
    nextButtonLoadingText: {
      control: "text",
      description: "The main button's word while it works",
    },
    changed: {
      control: "boolean",
      description:
        "One button for edit dialogs: Cancel while false, the main button while true",
    },
    currentStep: {
      control: { type: "number", min: 1, max: 10, step: 1 },
      description: "Current step (used by the centered Stepper)",
    },
    totalSteps: {
      control: { type: "number", min: 1, max: 10, step: 1 },
      description: "Total number of steps",
    },
    stepper: {
      control: "boolean",
      description: "Whether to render the centered stepper",
    },
    error: {
      control: "text",
      description:
        "Plain red words when the main button failed. null keeps an empty line for them",
    },
    errorPlace: {
      control: "select",
      options: ["above", "beside"],
      description: "Where the words sit from 640. Always above on phones",
    },
    danger: {
      control: "boolean",
      description: "Draw the main button as an outlined danger action",
    },
    onBack: { action: "back-clicked" },
    onNext: { action: "next-clicked" },
    onRemove: { action: "remove-clicked" },
    onCancel: { action: "cancel-clicked" },
  },
};

export const Default = {
  args: {
    showBackButton: true,
    showNextButton: true,
    currentStep: 2,
    totalSteps: 4,
  },
};

export const NextDisabled = {
  args: {
    showBackButton: true,
    showNextButton: true,
    nextButtonDisabled: true,
    currentStep: 1,
    totalSteps: 4,
  },
};

export const NextOnly = {
  args: {
    showBackButton: false,
    showNextButton: true,
  },
};

export const NothingChanged = {
  args: {
    changed: false,
    nextButtonText: "Save",
  },
};

export const Changed = {
  args: {
    changed: true,
    nextButtonText: "Save",
  },
};

export const RemoveAndSave = {
  args: {
    showBackButton: false,
    showRemoveButton: true,
    showNextButton: true,
    nextButtonText: "Save",
  },
};

export const ErrorAbove = {
  args: {
    showNextButton: true,
    nextButtonText: askOrganizer.submitButton,
    error: askOrganizer.sendFailed,
  },
};

export const ErrorBeside = {
  args: {
    showCancelButton: true,
    showNextButton: true,
    danger: true,
    nextButtonText: deleteAccount.confirm,
    error: profile.deleteAccountFailed,
    errorPlace: "beside",
  },
};

export const Working = {
  args: {
    showNextButton: true,
    nextButtonText: "Send",
    nextButtonLoading: true,
    nextButtonLoadingText: "Sending",
  },
};
