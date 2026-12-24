import React from "react";
import RadioButton from "../../app/components/controls/RadioButton";
import { PALETTE_OPTIONS } from "../../lib/propNormalization";
import { within, userEvent, expect } from "storybook/test";

export default {
  title: "Components/Controls/RadioButton",
  component: RadioButton,
  parameters: {
    layout: "centered",
    backgrounds: {
      default: "dark",
      values: [
        { name: "light", value: "#ffffff" },
        { name: "dark", value: "#000000" },
      ],
    },
  },
  argTypes: {
    checked: {
      control: "boolean",
      description: "Whether the radio is checked",
    },
    palette: {
      control: "select",
      options: [...PALETTE_OPTIONS],
      description: "Default is for dark surfaces, inverse for light ones",
    },
    disabled: {
      control: "boolean",
      description: "Whether the radio is disabled",
    },
    label: {
      control: "text",
      description: "Label beside the radio",
    },
    subtext: {
      control: "text",
      description: "Hint under the label",
    },
  },
};

const Controlled = (args) => {
  const [checked, setChecked] = React.useState(args.checked);
  return (
    <RadioButton
      {...args}
      checked={checked}
      onChange={(data) => setChecked(data.checked)}
    />
  );
};

export const Default = {
  args: { checked: false, palette: "default", label: "Default radio" },
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole("radio");
    expect(input).not.toBeChecked();
    await userEvent.click(input);
    expect(input).toBeChecked();
  },
  render: Controlled,
};

export const Checked = {
  args: { checked: true, palette: "default", label: "Checked radio" },
  render: Controlled,
};

export const WithSubtext = {
  args: {
    checked: false,
    palette: "default",
    label: "Radio label",
    subtext: "Nunc sed hendrerit consequat.",
  },
  render: Controlled,
};

/** Every palette, checked and disabled combination from the Figma set. */
export const Matrix = {
  render: () => (
    <div className="flex">
      {PALETTE_OPTIONS.map((palette) => (
        <div
          key={palette}
          className={`flex flex-col gap-4 p-8 ${
            palette === "inverse"
              ? "bg-[var(--color-surface-invert-brand-primary)]"
              : "bg-black"
          }`}
        >
          {[false, true].flatMap((checked) =>
            [false, true].map((disabled) => (
              <RadioButton
                key={`${checked}-${disabled}`}
                defaultChecked={checked}
                disabled={disabled}
                palette={palette}
                name={`${palette}-${checked}-${disabled}`}
                label={`${checked ? "Checked" : "Unchecked"}${
                  disabled ? ", disabled" : ""
                }`}
              />
            )),
          )}
        </div>
      ))}
    </div>
  ),
};
