import FaqAccordion from "../../app/components/sections/Accordion";

export default {
  title: "Components/Sections/Accordion",
  component: FaqAccordion,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "Rows under one heading. `centered` is Learn: small rows, medium from 1024 and large from 1440, on the reading width. `split` is How it works: the heading sits beside the rows from 1024.",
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

export const Split = {
  args: {
    ...Default.args,
    layout: "split",
    firstOpen: false,
    lead: "Any member can raise these.",
  },
};
