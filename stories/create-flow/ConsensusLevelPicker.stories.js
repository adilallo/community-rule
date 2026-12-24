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
      description: "51 is more than half, 100 everyone, 0 no set share",
    },
    words: { control: "text", description: "The sentence the Rule prints" },
    silenceCountsAsYes: { control: "boolean" },
    people: { control: { type: "number", min: 1 } },
    onChange: { action: "change" },
  },
  render: function Picker({ level, words, onChange, ...args }) {
    const [value, setValue] = React.useState({ level, words });
    return (
      <div className="mx-auto max-w-[512px]">
        <ConsensusLevelPicker
          {...args}
          level={value.level}
          words={value.words}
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

export const MoreThanHalf = { args: { level: 51 } };

export const NoSetShare = { args: { level: 0 } };

/** Lazy consensus counts silence as a yes. */
export const SilenceCountsAsYes = {
  args: { level: 0, silenceCountsAsYes: true },
};

export const BetweenTwoStops = {
  args: { level: 72, words: "At least 72 percent of the members in the room" },
};

export const NoShareInTheWords = {
  args: { level: 75, words: "We talk until it feels right." },
};

/** Only the share changes in a community's own sentence. */
export const MovedByKeyboard = {
  args: { level: 67, words: "Two thirds of us, counted by hand." },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    canvas.getByRole("slider").focus();
    await userEvent.keyboard("{PageUp}");
    await expect(canvas.getByRole("textbox")).toHaveValue(
      "Three quarters of us, counted by hand.",
    );
  },
};
