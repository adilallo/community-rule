import React from "react";
import Switch from "../../app/components/controls/Switch";

export default {
  title: "Components/Controls/Switch",
  component: Switch,
  parameters: {
    layout: "centered",
    backgrounds: {
      default: "dark",
      values: [{ name: "dark", value: "#000000" }],
    },
  },
  argTypes: {
    on: {
      control: "boolean",
      description: "Whether the switch is on (Figma prop)",
    },
    text: {
      control: "text",
      description: "Label beside the switch (Figma prop)",
    },
    disabled: {
      control: "boolean",
      description: "Whether the switch is disabled",
    },
    onChange: {
      action: "changed",
      description: "Callback fired when the switch is toggled",
    },
  },
};

export const Default = {
  args: { on: false, text: "Switch label" },
};

export const On = {
  args: { on: true, text: "Switch label" },
};

export const WithoutLabel = {
  args: { on: false },
};

export const Disabled = {
  args: { on: true, disabled: true, text: "Switch label" },
};

export const Interactive = {
  render: () => {
    const [on, setOn] = React.useState(false);
    return (
      <Switch on={on} onChange={() => setOn(!on)} text="Enable notifications" />
    );
  },
};
