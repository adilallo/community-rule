import ContentLockup from "../../app/components/type/ContentLockup";

export default {
  title: "Components/Type/ContentLockup",
  component: ContentLockup,
  parameters: {
    layout: "centered",
  },
  argTypes: {
    title: { control: { type: "text" } },
    subtitle: { control: { type: "text" } },
    description: { control: { type: "text" } },
    ctaText: { control: { type: "text" } },
    ctaHref: { control: { type: "text" } },
    buttonClassName: { control: { type: "text" } },
    variant: {
      control: { type: "select" },
      options: ["hero", "feature", "ask"],
    },
    linkText: { control: { type: "text" } },
    linkHref: { control: { type: "text" } },
  },
};

export const Hero = {
  args: {
    title: "Collaborate",
    subtitle: "with clarity",
    description:
      "Help your community make important decisions in a way that reflects its unique values.",
    ctaText: "Learn how Community Rule works",
    ctaHref: "#",
    variant: "hero",
  },
};

export const Feature = {
  args: {
    title: "Build",
    subtitle: "consensus",
    description:
      "Create structured decision-making processes that help your community reach agreement on important matters.",
    ctaText: "Explore consensus methods",
    ctaHref: "#",
    variant: "feature",
  },
};

export const FeatureWithLink = {
  args: {
    title: "Tools for the parts that get hard",
    subtitle:
      "Every group runs into the same knots. CommunityRule gives you a way through, and a written record of what you decided.",
    variant: "feature",
    linkText: "Explore the toolkit",
    linkHref: "/learn",
  },
};

export const Ask = {
  args: {
    title: "Still have questions?",
    subtitle: "Get answers from an experienced organizer",
    variant: "ask",
  },
};
