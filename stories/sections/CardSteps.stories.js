import CardSteps from "../../app/components/sections/CardSteps";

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
    title: "How CommunityRule helps",
    subtitle: "Here's a quick overview of the process, from start to finish.",
    steps: [
      {
        text: "See what has worked for other communities",
      },
      {
        text: "Decide how you will decide, while things are calm",
      },
      {
        text: "Invite your members and change it together as you grow",
      },
    ],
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
