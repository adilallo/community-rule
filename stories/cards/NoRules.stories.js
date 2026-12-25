import NoRules from "../../app/components/cards/NoRules";
import profile from "../../messages/en/pages/profile.json";

export default {
  title: "Components/Cards/NoRules",
  component: NoRules,
  parameters: {
    layout: "centered",
    backgrounds: { default: "dark" },
    docs: {
      description: {
        component:
          "Empty state for Your Rules on Profile when a member has no Rules yet.",
      },
    },
  },
  argTypes: {
    title: { control: "text" },
    description: { control: "text" },
    createLabel: { control: "text" },
    browseLabel: { control: "text" },
    browseHref: { control: "text" },
    kitLabel: { control: "text" },
    kitHref: { control: "text" },
    onCreate: { action: "create" },
  },
};

export const Default = {
  args: {
    title: profile.emptyCardTitle,
    description: profile.emptyCardBody,
    createLabel: profile.emptyCardCreate,
    browseLabel: profile.emptyCardBrowse,
    browseHref: "/templates",
    kitLabel: profile.emptyCardKit,
    kitHref: "/kit",
    className: "max-w-[560px]",
  },
};

export const AfterLastRuleDeleted = {
  args: {
    ...Default.args,
    title: profile.emptyCardTitleReturn,
    description: profile.emptyCardBodyReturn,
  },
};
