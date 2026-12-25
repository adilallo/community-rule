import React from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import HelpTip from "../../app/components/controls/HelpTip";
import partHelp from "../../messages/en/create/customRule/partHelp.json";

export default {
  title: "Components/Controls/HelpTip",
  component: HelpTip,
  parameters: { layout: "padded" },
  argTypes: {
    children: { control: "text", description: "The words the icon follows" },
    name: { control: "text", description: "Read out as “About {name}”" },
    tip: { control: "text", description: "What the tip says" },
  },
  render: ({ children, ...args }) => (
    <div className="flex max-w-[512px] flex-col gap-2">
      <div className="text-medium-paragraph text-[color:var(--color-content-default-primary)]">
        <HelpTip {...args}>
          <label htmlFor="help-tip-field">{children}</label>
        </HelpTip>
      </div>
      <textarea id="help-tip-field" className="field field-area" />
    </div>
  ),
};

export const Default = {
  args: {
    children: "Consensus level",
    name: "Consensus level",
    tip: partHelp.decisionApproaches.consensusLevel,
  },
};

export const Open = {
  args: Default.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "About Consensus level" }),
    );
    await waitFor(() => expect(canvas.getByRole("tooltip")).toBeVisible());
  },
};

/** On a phone the icon stays on the line of the last word. */
export const LongLabel = {
  args: {
    children: "What does this value mean to your community?",
    name: "What does this value mean to your community?",
    tip: partHelp.coreValues.meaning,
  },
};

export const InDialog = {
  args: Default.args,
  render: ({ children, ...args }) => (
    <div
      role="dialog"
      aria-label="Card"
      className="mx-auto h-[220px] w-full max-w-[300px] overflow-y-auto rounded-[var(--radius-500)] border border-solid border-[var(--color-border-default-secondary)] bg-[var(--color-surface-default-primary)] p-5"
    >
      <div className="text-medium-paragraph text-[color:var(--color-content-default-primary)]">
        <HelpTip {...args}>{children}</HelpTip>
      </div>
      <div className="h-[400px]" />
    </div>
  ),
};
