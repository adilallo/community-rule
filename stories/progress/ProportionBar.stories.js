import ProportionBar from "../../app/components/progress/ProportionBar";
import { PROPORTION_BAR_STATE_OPTIONS } from "../../lib/propNormalization";

export default {
  title: "Components/Progress/ProportionBar",
  component: ProportionBar,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "Proportion bar component for showing completion percentage. Displays a 3-segment proportion bar with support for partial fills.",
      },
    },
  },
  argTypes: {
    progress: {
      control: { type: "select" },
      options: [...PROPORTION_BAR_STATE_OPTIONS],
      description: "Proportion state (format: segments-partial)",
    },
  },
  tags: ["autodocs"],
};

export const Default = {
  args: {
    progress: "3-2",
  },
  render: (args) => (
    <div className="w-[300px]">
      <ProportionBar {...args} />
    </div>
  ),
};

export const CreateFlowFooterWidth = {
  args: {
    progress: "1-1",
  },
  render: (args) => (
    <div className="w-full max-w-[640px] bg-black p-4">
      <ProportionBar {...args} />
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story:
          "Matches the create-flow footer: three segments with partial fill in the first segment (`1-1` on community name).",
      },
    },
    backgrounds: { default: "dark" },
  },
};

export const AllStates = {
  args: {},
  render: (_args) => (
    <div className="space-y-4 w-[300px]">
      {PROPORTION_BAR_STATE_OPTIONS.map((progress) => (
        <ProportionBar key={progress} {..._args} progress={progress} />
      ))}
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: "Different proportion states of the proportion bar component.",
      },
    },
  },
};
