import type { Meta, StoryObj } from "@storybook/react";
import Accordion from "../../app/components/layout/Accordion";
import { ACCORDION_SIZE_OPTIONS } from "../../lib/propNormalization";

const meta: Meta<typeof Accordion> = {
  title: "Components/Layout/Accordion",
  component: Accordion,
  parameters: {
    layout: "padded",
    backgrounds: { default: "dark" },
  },
  argTypes: {
    size: { control: { type: "select" }, options: [...ACCORDION_SIZE_OPTIONS] },
  },
};

export default meta;

type Story = StoryObj<typeof Accordion>;

const content = {
  title: "What is CommunityRule, and who is it for?",
  children: "CommunityRule helps groups write operating manuals.",
};

export const Large: Story = { args: { ...content, size: "l" } };
export const Medium: Story = { args: { ...content, size: "m" } };
export const Small: Story = { args: { ...content, size: "s" } };

export const Expanded: Story = {
  args: { ...content, size: "m", defaultOpen: true },
};

export const WithSubhead: Story = {
  args: { ...content, size: "m", subhead: "About the project" },
};

/** The Learn questions: small, medium from 1024, large from 1440. */
export const Responsive: Story = {
  args: { ...content, size: "s", className: "lg:accordion-m xl:accordion-l" },
};
