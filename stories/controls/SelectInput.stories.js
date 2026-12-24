import React, { useState } from "react";
import SelectInput from "../../app/components/controls/SelectInput";

export default {
  title: "Components/Controls/SelectInput",
  component: SelectInput,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "Pick one option from a list. Figma: `Control / Select Input` (6287:7135). Hover, focus and open come from the browser.",
      },
    },
  },
  argTypes: {
    labelText: { control: { type: "text" } },
    placeholder: { control: { type: "text" } },
    textHint: { control: { type: "text" } },
    hasHelpIcon: { control: { type: "boolean" } },
    hasAsterisk: { control: { type: "boolean" } },
    hasOptionalText: { control: { type: "boolean" } },
    disabled: { control: { type: "boolean" } },
    error: { control: { type: "boolean" } },
  },
};

const options = [
  { value: "option1", label: "Option 1" },
  { value: "option2", label: "Option 2" },
  { value: "option3", label: "Option 3" },
];

const Template = (args) => {
  const [value, setValue] = useState(args.value ?? "");
  return (
    <div className="w-[320px]">
      <SelectInput
        {...args}
        value={value}
        onChange={(data) => setValue(data.target.value)}
        options={options}
      />
    </div>
  );
};

export const Default = {
  args: { labelText: "Role", placeholder: "Choose an option" },
  render: Template,
};

export const Filled = {
  args: { labelText: "Role", value: "option2" },
  render: Template,
};

export const Error = {
  args: {
    labelText: "Role",
    placeholder: "Choose an option",
    error: true,
    textHint: "Choose an option to continue",
  },
  render: Template,
};

export const Disabled = {
  args: { labelText: "Role", value: "option2", disabled: true },
  render: Template,
};
