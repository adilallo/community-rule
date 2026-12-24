import React from "react";
import TextInput from "../../app/components/controls/TextInput";
import { TEXT_INPUT_SIZE_OPTIONS } from "../../lib/propNormalization";

export default {
  title: "Components/Controls/TextInput",
  component: TextInput,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "One-line field. Figma: `Control / Text Input` (5944:59685). Medium is 44px tall and 40px on phones; small stays 40px. Hover, focus and active come from the browser.",
      },
    },
  },
  argTypes: {
    inputSize: {
      control: { type: "select" },
      options: [...TEXT_INPUT_SIZE_OPTIONS],
    },
    label: { control: { type: "text" } },
    placeholder: { control: { type: "text" } },
    textHint: { control: { type: "text" } },
    hasFormHeader: { control: { type: "boolean" } },
    hasHelpIcon: { control: { type: "boolean" } },
    disabled: { control: { type: "boolean" } },
    readOnly: { control: { type: "boolean" } },
    error: { control: { type: "boolean" } },
  },
};

const Template = ({ value: initial = "", ...args }) => {
  const [value, setValue] = React.useState(initial);
  return (
    <div className="w-[320px]">
      <TextInput
        {...args}
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
    </div>
  );
};

export const Default = {
  args: { label: "Community name", placeholder: "Enter a name" },
  render: Template,
};

export const Small = {
  args: { ...Default.args, inputSize: "small" },
  render: Template,
};

export const Filled = {
  args: { ...Default.args, value: "Mutual Aid Colorado", textHint: "19/48" },
  render: Template,
};

export const Error = {
  args: {
    ...Default.args,
    error: true,
    textHint: "Enter a name to continue",
  },
  render: Template,
};

export const Disabled = {
  args: { ...Default.args, value: "Mutual Aid Colorado", disabled: true },
  render: Template,
};

export const ReadOnly = {
  args: { ...Default.args, value: "Mutual Aid Colorado", readOnly: true },
  render: Template,
};
