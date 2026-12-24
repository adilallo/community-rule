import Step from "../../app/components/cards/Step";
import { STEP_SIZE_OPTIONS } from "../../lib/propNormalization";

export default {
  title: "Components/Cards/Step",
  component: Step,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "Figma Card / Step: numbered tile with descriptive text. Supports explicit size variants (small, medium, large, xlarge) matching Figma, or responsive layouts when size is not specified.",
      },
    },
  },
  argTypes: {
    number: {
      control: { type: "number", min: 1, max: 9 },
      description: "The number to display on the card",
    },
    text: {
      control: { type: "text" },
      description: "The descriptive text for this step",
    },
    size: {
      control: { type: "select" },
      options: [undefined, ...STEP_SIZE_OPTIONS],
      description:
        "Leave empty for the responsive card: S below 430, M to 1023, L to 1439, XL from 1440",
    },
  },
  tags: ["autodocs"],
};

export const Default = {
  args: {
    number: 1,
    text: "Document how your community makes decisions",
  },
};

export const Small = {
  args: {
    number: 1,
    text: "Document how your community makes decisions",
    size: "small",
  },
};

export const Medium = {
  args: {
    number: 1,
    text: "Document how your community makes decisions",
    size: "medium",
  },
};

export const Large = {
  args: {
    number: 1,
    text: "Document how your community makes decisions",
    size: "large",
  },
};

export const XLarge = {
  args: {
    number: 1,
    text: "Document how your community makes decisions",
    size: "xlarge",
  },
};

export const AllSizes = {
  render: () => (
    <div className="space-y-8">
      <div>
        <h3 className="mb-4 text-lg font-semibold">Small</h3>
        <Step
          number={1}
          text="Document how your community makes decisions"
          size="small"
        />
      </div>
      <div>
        <h3 className="mb-4 text-lg font-semibold">Medium</h3>
        <Step
          number={2}
          text="Document how your community makes decisions"
          size="medium"
        />
      </div>
      <div>
        <h3 className="mb-4 text-lg font-semibold">Large</h3>
        <Step
          number={3}
          text="Document how your community makes decisions"
          size="large"
        />
      </div>
      <div>
        <h3 className="mb-4 text-lg font-semibold">XLarge</h3>
        <Step
          number={1}
          text="Document how your community makes decisions"
          size="xlarge"
        />
      </div>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story:
          "Shows all four size variants side by side to compare the different layouts and typography.",
      },
    },
  },
};

export const AllNumbers = {
  args: {
    number: 1,
    text: "Example card text",
  },
  render: (args) => (
    <div className="space-y-4">
      <Step {...args} number={1} text="First step in the process" />
      <Step {...args} number={2} text="Second step with different content" />
      <Step {...args} number={3} text="Third and final step of the workflow" />
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story:
          "Shows three Step tiles with different content to demonstrate the visual hierarchy.",
      },
    },
  },
};

export const LongText = {
  args: {
    number: 1,
    text: "This is a much longer piece of text that demonstrates how the card handles content that spans multiple lines and requires more space to display properly",
  },
  parameters: {
    docs: {
      description: {
        story:
          "Demonstrates how the card handles longer text content across different breakpoints.",
      },
    },
  },
};
