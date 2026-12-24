import React from "react";
import TextArea from "../../app/components/controls/TextArea";

export default {
  title: "Components/Controls/TextArea",
  component: TextArea,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "Multi-line field. Figma: `Control / Text Area` (5944:60260). Starts at 64px, grows with its text to 122px, then scrolls. Hover, focus and active come from the browser.",
      },
    },
  },
  argTypes: {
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

const LONG =
  "We share food, tools and time across the neighborhood. Members meet every other week, split the work by who has room that month, and decide together when something would change how the group runs. Anyone can ask for help without giving a reason.";

const Template = ({ value: initial = "", ...args }) => {
  const [value, setValue] = React.useState(initial);
  return (
    <div className="w-[320px]">
      <TextArea
        {...args}
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
    </div>
  );
};

export const Default = {
  args: { label: "Description", placeholder: "Describe your community" },
  render: Template,
};

export const Filled = {
  args: { ...Default.args, value: LONG, textHint: "240/800" },
  render: Template,
};

export const Error = {
  args: {
    ...Default.args,
    error: true,
    textHint: "Enter a description to continue",
  },
  render: Template,
};

export const Disabled = {
  args: { ...Default.args, value: LONG, disabled: true },
  render: Template,
};

export const ReadOnly = {
  args: { ...Default.args, value: LONG, readOnly: true },
  render: Template,
};
