import TripleTextBlock from "../../app/components/type/TripleTextBlock";

export default {
  title: "Components/Type/TripleTextBlock",
  component: TripleTextBlock,
  parameters: { layout: "fullscreen" },
};

export const Default = {
  args: {
    columns: [
      {
        title: "Share Leadership and Prevent Burnout",
        description:
          "Rotating roles and setting clear expectations for contributions can prevent a few people from taking on too much.",
        lgTitle: "Frameworks for Community Governance",
        lgDescription:
          "CommunityRule provides customizable templates that help communities define decision-making structures.",
      },
      {
        title: "Establish Transparent, Inclusive Decision-Making",
        description:
          "Deciding early on how your group makes choices can prevent confusion.",
        lgTitle: "Empowering Self-Governance",
        lgDescription:
          "The platform enables communities to foster transparency and accountability.",
      },
      {
        title: "Address Conflicts Before They Grow",
        description:
          "A basic conflict resolution process can prevent disputes from escalating.",
        lgTitle: "Flexible & Open-Source Approach",
        lgDescription:
          "Users can modify existing governance templates or create their own.",
      },
    ],
  },
};
