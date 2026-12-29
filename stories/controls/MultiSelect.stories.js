import React from "react";
import MultiSelect from "../../app/components/controls/MultiSelect";
import communityStructure from "../../messages/en/create/community/communityStructure.json";

export default {
  title: "Components/Controls/MultiSelect",
  component: MultiSelect,
  parameters: {
    layout: "centered",
  },
  argTypes: {
    label: {
      control: "text",
      description: "Label displayed above the chip set",
    },
    hasHelpIcon: {
      control: "boolean",
      description: "Whether to show the help icon next to the label",
    },
    size: {
      control: "select",
      options: ["s", "m"],
      description: "Size variant of the chips",
    },
    gapSize: {
      control: "select",
      options: ["s", "m"],
      description: "Space around the chips when it differs from their size",
    },
    palette: {
      control: "select",
      options: ["default", "inverse"],
      description: "Color palette applied to the chips",
    },
    errorMessage: {
      control: "text",
      description: "Red words for a question left unanswered",
    },
    errorLine: {
      control: "select",
      options: ["kept", "below"],
      description:
        "A line that is always free, or over what is under the chips",
    },
    hasAddButton: {
      control: "boolean",
      description: "Whether to show the add button",
    },
    addButtonText: {
      control: "text",
      description: "Text rendered on the add button",
    },
    hasFormHeader: {
      control: "boolean",
      description: "Whether to show the label/help-icon header",
    },
    onChipClick: { action: "chip-clicked" },
    onAddClick: { action: "add-clicked" },
  },
};

const defaultOptions = communityStructure.organizationTypes
  .slice(0, 4)
  .map((option, index) => ({
    ...option,
    state: index === 1 ? "selected" : "unselected",
  }));

export const Default = {
  args: {
    label: communityStructure.mainKindMultiSelect.label,
    hasHelpIcon: false,
    size: "m",
    palette: "default",
    options: defaultOptions,
    hasAddButton: true,
    addButtonText: communityStructure.mainKindMultiSelect.addButtonText,
    hasFormHeader: true,
  },
};

export const Small = {
  args: {
    ...Default.args,
    size: "s",
  },
};

export const Inverse = {
  args: {
    ...Default.args,
    palette: "inverse",
  },
};

export const NoAddButton = {
  args: {
    ...Default.args,
    hasAddButton: false,
  },
};
