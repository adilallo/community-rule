import Selection from "../../app/components/cards/Selection";

export default {
  title: "Components/Cards/Selection",
  component: Selection,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "Figma Card / Selection (16775:28761). One card for the tiles and for the rows on Decisions. Hover and focus are CSS.",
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

export const AllStates = {
  render: () => (
    <div className="flex flex-col gap-[var(--space-300)]">
      {[
        {},
        { hasRecommendedTag: true },
        { selected: true },
        { disabled: true },
        { statusLine: "Covers chat" },
      ].map((state) => (
        <Selection
          key={Object.keys(state)[0] ?? "default"}
          {...args}
          {...state}
        />
      ))}
    </div>
  ),
};
