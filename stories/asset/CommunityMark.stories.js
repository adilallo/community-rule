import CommunityMark from "../../app/components/asset/CommunityMark";

export default {
  title: "Components/Asset/CommunityMark",
  component: CommunityMark,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "Stands for a community with no logo: one of twelve shapes with the first letter of its name cut out. The same name always gets the same shape.",
      },
    },
  },
  argTypes: {
    name: {
      control: { type: "text" },
      description: "The community's name",
    },
  },
  args: { className: "size-[96px]" },
};

export const Default = { args: { name: "Garden Coop" } };

export const NoLetter = { args: { name: "🌱" } };
