import Selection from "../../app/components/cards/Selection";
import { SELECTION_ORIENTATION_OPTIONS } from "../../lib/propNormalization";

export default {
  title: "Components/Cards/Selection",
  component: Selection,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "Figma Card / Selection (16775:28761). `vertical` is the deck tile, `horizontal` the wider row used on Decisions. Hover and focus are CSS.",
      },
    },
  },
  argTypes: {
    label: { control: { type: "text" } },
    supportText: { control: { type: "text" } },
    statusLine: { control: { type: "text" } },
    hasRecommendedTag: { control: { type: "boolean" } },
    selected: { control: { type: "boolean" } },
    disabled: { control: { type: "boolean" } },
    hasHelpIcon: { control: { type: "boolean" } },
    orientation: {
      control: { type: "select" },
      options: SELECTION_ORIENTATION_OPTIONS,
    },
    onClick: { action: "clicked" },
  },
  decorators: [
    (Story) => (
      <div className="w-[368px] max-w-full">
        <Story />
      </div>
    ),
  ],
  tags: ["autodocs"],
};

const args = {
  label: "Signal",
  supportText: "Private group chats for day-to-day coordination.",
};

export const Default = { args };

export const HasRecommendedTag = { args: { ...args, hasRecommendedTag: true } };

export const Selected = { args: { ...args, selected: true } };

export const Disabled = { args: { ...args, disabled: true } };

export const HasStatusLine = {
  args: { ...args, statusLine: "Covers chat", selected: true },
};

export const Horizontal = {
  args: { ...args, orientation: "horizontal", hasRecommendedTag: true },
};

export const HasFooter = {
  args: {
    ...args,
    hasRecommendedTag: true,
    footer: (
      <a className="text-x-small-paragraph underline" href="#footer">
        Another card
      </a>
    ),
  },
};

export const AllStates = {
  render: () => (
    <div className="flex flex-col gap-[var(--space-300)]">
      {SELECTION_ORIENTATION_OPTIONS.flatMap((orientation) =>
        [
          {},
          { hasRecommendedTag: true },
          { selected: true },
          { disabled: true },
          { statusLine: "Covers chat" },
        ].map((state) => (
          <Selection
            key={`${orientation}-${Object.keys(state)[0] ?? "default"}`}
            {...args}
            {...state}
            orientation={orientation}
          />
        )),
      )}
    </div>
  ),
};
