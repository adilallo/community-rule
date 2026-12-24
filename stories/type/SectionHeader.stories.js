import SectionHeader from "../../app/components/type/SectionHeader";

export default {
  title: "Components/Type/SectionHeader",
  component: SectionHeader,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "Figma Type / Section Header ([17411:10981](https://www.figma.com/design/agv0VBLiBlcnSAaiAORgPR/Community-Rule-System?node-id=17411-10981)). Stacked below 1024, two halves from 1024.",
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="page-container section-space">
        <Story />
      </div>
    ),
  ],
  argTypes: {
    title: { control: { type: "text" } },
    subtitle: { control: { type: "text" } },
    hasSmallPhoneText: {
      control: { type: "boolean" },
      description: "Keeps the smaller phone text up to 639 (Rule Stack)",
    },
  },
  tags: ["autodocs"],
};

export const Default = {
  args: {
    title: "How CommunityRule works",
    subtitle: "Here's a quick overview of the process, from start to finish.",
  },
};

export const HasSmallPhoneText = {
  args: {
    title: "Popular templates",
    subtitle:
      "These are popular patterns for making decisions in mutual aid and open source communities.",
    hasSmallPhoneText: true,
  },
};

export const LongText = {
  args: {
    title: "A long section title that takes more than one line on every screen",
    subtitle:
      "These are popular patterns for making decisions in mutual aid and open source communities. You can use them as they are or as a starting place for customizing your own CommunityRule.",
  },
};
