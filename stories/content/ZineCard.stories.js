import React from "react";
import ZineCard from "../../app/components/content/ZineCard";

export default {
  title: "Components/Content/ZineCard",
  component: ZineCard,
  parameters: {
    docs: {
      description: {
        component:
          "The card of one Anthology zine, or of the guide on Learn. The cover sits beside the words on a phone and above them from `verticalFrom` up, and its color fills the whole card.",
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="max-w-[368px]">
        <Story />
      </div>
    ),
  ],
};

export const DarkWords = {
  args: {
    title: "Roles, Yes. Bosses, No",
    description: "Somebody in your group already decides. Write down who.",
    date: "2027-02-18",
    href: "/blog/making-decisions-without-hierarchy",
    card: {
      cover: "zines/001-card.svg",
      color: "#FFE800",
      minutes: 12,
    },
  },
};

export const LightWords = {
  args: {
    title: "The Smallest Room",
    description: "A group can manage a conflict it cannot end.",
    date: "2027-02-18",
    href: "/blog/resolving-active-conflicts",
    card: {
      cover: "zines/005-card.svg",
      color: "#435060",
      lightWords: true,
      minutes: 13,
    },
  },
};

export const Guide = {
  args: {
    title: "How your community writes its Rule",
    description:
      "Sketch your Rule in CommunityRule, then make it your community’s own over five short meetings.",
    date: "2027-02-18",
    href: "/how-it-works",
    card: { cover: "guide-card-poster.webp", color: "#D1BDF3" },
    coverIsTitle: true,
  },
};
