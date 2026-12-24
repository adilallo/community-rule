import FaqAccordion from "../../app/components/sections/Accordion";

export default {
  title: "Components/Sections/Accordion",
  component: FaqAccordion,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The questions on Learn. Rows are small, medium from 1024 and large from 1440, on the reading width of the page grid.",
      },
    },
  },
  argTypes: {
    title: { control: { type: "text" } },
  },
};

export const Default = {
  args: {
    title: "Get answers to your questions",
    items: [
      {
        title: "What is CommunityRule, and who is it for?",
        answer:
          "CommunityRule helps groups write operating manuals that reflect their values and decision-making needs.",
      },
      {
        title: "Is CommunityRule free to use?",
        answer: "Yes. You can explore templates and draft rules without a subscription.",
      },
    ],
  },
};
