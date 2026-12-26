import { useState } from "react";
import Create from "../../app/components/modals/Create";
import TextArea from "../../app/components/controls/TextArea";
import TextInput from "../../app/components/controls/TextInput";
import coreValues from "../../messages/en/create/customRule/coreValues.json";
import decisionApproaches from "../../messages/en/create/customRule/decisionApproaches.json";
import wizard from "../../messages/en/create/customRule/customMethodCardWizard.json";

const lazyConsensus = decisionApproaches.methods.find(
  (method) => method.id === "lazy-consensus",
);

export default {
  title: "Components/Modals/Create",
  component: Create,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "Create dialog component with portal rendering, keyboard navigation, and focus trap. Supports multi-step workflows with stepper integration. Used for the create flow in the application.",
      },
    },
  },
  argTypes: {
    isOpen: {
      control: { type: "boolean" },
    },
    title: {
      control: { type: "text" },
    },
    description: {
      control: { type: "text" },
    },
    showBackButton: {
      control: { type: "boolean" },
    },
    showNextButton: {
      control: { type: "boolean" },
    },
    showRemoveButton: {
      control: { type: "boolean" },
    },
    nextButtonDisabled: {
      control: { type: "boolean" },
    },
    changed: {
      control: { type: "boolean" },
    },
    presentation: {
      control: { type: "select" },
      options: ["fullscreen", "bottomSheet"],
    },
    currentStep: {
      control: { type: "number", min: 1, max: 5 },
    },
    totalSteps: {
      control: { type: "number", min: 1, max: 5 },
    },
  },
  tags: ["autodocs"],
};

const Template = (args) => {
  return (
    <Create {...args} isOpen={true} onClose={() => {}}>
      {args.children}
    </Create>
  );
};

export const Default = {
  args: {
    isOpen: true,
    title: wizard.steps[1].title,
    description: wizard.steps[1].description,
    children: (
      <div className="space-y-4">
        <TextInput label={wizard.steps[1].title} value="" />
        <p className="text-[12px] text-[var(--color-content-default-tertiary)]">
          0/48
        </p>
      </div>
    ),
    showBackButton: true,
    showNextButton: true,
    backButtonText: "Back",
    nextButtonText: "Next",
    nextButtonDisabled: false,
  },
  render: Template,
};
export const WithStepper = {
  args: {
    isOpen: true,
    title: wizard.steps[1].title,
    description: wizard.steps[1].description,
    children: (
      <div className="space-y-4">
        <TextInput label={wizard.steps[1].title} value="" />
        <p className="text-[12px] text-[var(--color-content-default-tertiary)]">
          0/48
        </p>
      </div>
    ),
    showBackButton: true,
    showNextButton: true,
    backButtonText: "Back",
    nextButtonText: "Next",
    nextButtonDisabled: false,
    currentStep: 1,
    totalSteps: 3,
  },
  render: Template,
};
export const Step2 = {
  args: {
    isOpen: true,
    title: wizard.steps[2].title,
    description: wizard.steps[2].description,
    children: (
      <div className="space-y-4">
        <TextInput label={wizard.steps[2].title} value="" />
      </div>
    ),
    showBackButton: true,
    showNextButton: true,
    backButtonText: "Back",
    nextButtonText: "Next",
    nextButtonDisabled: false,
    currentStep: 2,
    totalSteps: 3,
  },
  render: Template,
};
export const Step3 = {
  args: {
    isOpen: true,
    title: wizard.steps[3].title,
    description: wizard.steps[3].description,
    children: (
      <div className="space-y-4">
        <p className="text-[var(--color-content-default-primary)]">
          {wizard.editModal.noCustomFieldsYet}
        </p>
      </div>
    ),
    showBackButton: true,
    showNextButton: true,
    backButtonText: "Back",
    nextButtonText: wizard.footer.finalize,
    nextButtonDisabled: false,
    currentStep: 3,
    totalSteps: 3,
  },
  render: Template,
};
export const WithCustomHeader = {
  args: {
    isOpen: true,
    headerContent: <div className="text-lg font-semibold">Custom header</div>,
    children: (
      <div className="space-y-4">
        <p className="text-[var(--color-content-default-primary)]">
          When headerContent is provided, the default title and description are
          not shown.
        </p>
      </div>
    ),
    showBackButton: false,
    showNextButton: true,
    nextButtonText: "Continue",
  },
  render: Template,
};
export const WithoutFooter = {
  args: {
    isOpen: true,
    title: "Simple Create Dialog",
    description: "This create dialog has no footer buttons",
    children: (
      <div className="space-y-4">
        <p className="text-[var(--color-content-default-primary)]">
          Modal content without footer
        </p>
      </div>
    ),
    showBackButton: false,
    showNextButton: false,
  },
  render: Template,
};
export const ValueDetail = {
  args: {
    isOpen: true,
    title: "Horizontalism",
    description: coreValues.detailModal.subtitle,
    children: (
      <div className="space-y-4">
        <p className="text-[var(--color-content-default-primary)]">
          Core value detail body.
        </p>
      </div>
    ),
    showBackButton: false,
    showNextButton: true,
    nextButtonText: coreValues.detailModal.addValueButton,
    nextButtonDisabled: false,
  },
  render: Template,
};
export const SelectedModuleRemove = {
  args: {
    isOpen: true,
    title: lazyConsensus.label,
    description: lazyConsensus.supportText,
    children: (
      <div className="space-y-4">
        <p className="text-[var(--color-content-default-primary)]">
          Selected module: danger Remove on the left, Cancel on the right until
          something changes.
        </p>
      </div>
    ),
    showBackButton: false,
    showRemoveButton: true,
    changed: false,
    nextButtonText: "Save",
  },
  render: Template,
};
/** One part of a longer dialog: the arrow, Escape and a press outside go back. */
export const HeaderBack = {
  args: {
    isOpen: true,
    title: decisionApproaches.sectionHeadings.corePrinciple,
    description: lazyConsensus.label,
    children: <TextInput label="Label" value="" />,
    showBackButton: false,
    nextButtonText: "Done",
    onHeaderBack: () => {},
    backAriaLabel: `Back to ${lazyConsensus.label}`,
  },
  render: Template,
};
export const NextButtonDisabled = {
  args: {
    isOpen: true,
    title: wizard.steps[1].title,
    description: wizard.steps[1].description,
    children: (
      <div className="space-y-4">
        <TextInput label={wizard.steps[1].title} value="" />
        <p className="text-[12px] text-[var(--color-content-default-tertiary)]">
          0/48
        </p>
      </div>
    ),
    showBackButton: true,
    showNextButton: true,
    backButtonText: "Back",
    nextButtonText: "Next",
    nextButtonDisabled: true,
    currentStep: 1,
    totalSteps: 3,
  },
  render: Template,
};

const lazyConsensusParts = [
  "corePrinciple",
  "stepByStepInstructions",
  "objectionsDeadlocks",
].map((section) => ({
  section,
  title: decisionApproaches.sectionHeadings[section],
  description: lazyConsensus.label,
  children: <TextArea defaultValue={lazyConsensus.sections[section]} />,
}));

/** It opens as tall as its tallest section. Next section fades in the words and nothing else moves. */
export const Sections = {
  args: { nextButtonText: "Next section", showBackButton: false },
  render: function Sections(args) {
    const [index, setIndex] = useState(0);
    const shown = lazyConsensusParts[index];
    return (
      <Create
        {...args}
        {...shown}
        isOpen
        otherSections={lazyConsensusParts.filter((part) => part !== shown)}
        onClose={() => {}}
        onNext={() => setIndex((index + 1) % lazyConsensusParts.length)}
      />
    );
  },
};
