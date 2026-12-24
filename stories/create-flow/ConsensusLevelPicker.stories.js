import React from "react";
import { expect, userEvent, within } from "storybook/test";
import ConsensusLevelPicker from "../../app/(app)/create/components/ConsensusLevelPicker";

export default {
  title: "Create Flow/ConsensusLevelPicker",
  component: ConsensusLevelPicker,
  parameters: { layout: "padded" },
  argTypes: {
    level: {
      control: { type: "number", min: 0, max: 100 },
      description: "51 is more than half, 100 everyone, 0 no number set",
    },
    canBeEmpty: { control: "boolean" },
    silenceCountsAsYes: { control: "boolean" },
    people: { control: { type: "number", min: 1 } },
    onChange: { action: "change" },
  },
  render: function Picker({ level, onChange, ...args }) {
    const [value, setValue] = React.useState(level);
    return (
      <div className="mx-auto max-w-[512px]">
        <ConsensusLevelPicker
          {...args}
          level={value}
          onChange={(next) => {
            setValue(next);
            onChange?.(next);
          }}
        />
      </div>
    );
  },
};

/** A card with no level of its own starts at three quarters. */
export const Default = { args: {} };

/** A card whose level is 0 can stay without a number. */
export const NoNumberSet = { args: { level: 0 } };

export const MoreThanHalf = { args: { level: 51 } };

export const TwoThirds = { args: { level: 67 } };

export const Everyone = { args: { level: 100 } };

export const BetweenTwoStops = { args: { level: 72 } };

/** Lazy consensus counts silence as a yes. */
export const SilenceCountsAsYes = {
  args: { level: 67, silenceCountsAsYes: true },
};

export const NoOneObjects = {
  args: { level: 100, silenceCountsAsYes: true },
};

/** A number moves the handle, and a key on the handle changes the number. */
export const FieldAndHandle = {
  args: { level: 67 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole("textbox");
    const slider = canvas.getByRole("slider");
    await userEvent.clear(field);
    await userEvent.type(field, "72");
    await expect(slider).toHaveAttribute("aria-valuenow", "72");
    slider.focus();
    await userEvent.keyboard("{PageUp}");
    await expect(field).toHaveValue("75");
  },
};
