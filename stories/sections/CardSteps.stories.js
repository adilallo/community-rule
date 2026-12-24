import CardSteps from "../../app/components/sections/CardSteps";
import home from "../../messages/en/pages/home.json";

export default {
  title: "Components/Sections/CardSteps",
  component: CardSteps,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "Marketing section (Figma SectionCardSteps) that composes **cards/Step** tiles with a section header and CTA. Use for sequential explainers on the home page and similar surfaces.",
      },
    },
  },
  argTypes: {
    title: {
      control: { type: "text" },
      description: "The main title for the section",
    },
    subtitle: {
      control: { type: "text" },
      description: "Supporting text beside / below the title on large screens",
    },
    steps: {
      control: { type: "object" },
      description: "Items rendered as **Step** cards (text)",
    },
  },
  tags: ["autodocs"],
};

export const Default = {
  args: {
    title: home.cardSteps.title,
    subtitle: home.cardSteps.subtitle,
    steps: Object.values(home.cardSteps.cards),
  },
};

export const CustomContent = {
  args: {
    title: "Our Process",
    subtitle: "Follow these simple steps to get started with your project.",
    steps: [
      {
        text: "Define your project requirements and goals",
      },
      {
        text: "Build structure with our team to create the perfect solution",
      },
      {
        text: "Launch and iterate based on user feedback",
      },
      {
        text: "Scale and optimize for continued success",
      },
    ],
  },
  parameters: {
    docs: {
      description: {
        story:
          "Example with custom content and four **Step** tiles to show flexibility.",
      },
    },
  },
};
