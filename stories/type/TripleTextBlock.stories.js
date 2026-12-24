import TripleTextBlock from "../../app/components/type/TripleTextBlock";

export default {
  title: "Components/Type/TripleTextBlock",
  component: TripleTextBlock,
  parameters: { layout: "fullscreen" },
};

export const Default = {
  args: {
    title: "Why groups write their rules down",
    ctaText: "Set up your community",
    ctaHref: "#",
    columns: [
      {
        title: "Share Leadership and Prevent Burnout",
        description:
          "Rotating roles and setting clear expectations for contributions can prevent a few people from taking on too much.",
      },
      {
        title: "Establish Transparent, Inclusive Decision-Making",
        description:
          "Deciding early on how your group makes choices can prevent confusion.",
      },
      {
        title: "Address Conflicts Before They Grow",
        description:
          "A basic conflict resolution process can prevent disputes from escalating.",
      },
    ],
  },
};
