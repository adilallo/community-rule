import HeroBanner from "../../app/components/sections/HeroBanner";
import { RuleInThisBrowser } from "../../app/(marketing)/_components/RuleInThisBrowser";
import home from "../../messages/en/pages/home.json";

export default {
  title: "Components/Sections/HeroBanner",
  component: HeroBanner,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "Home hero: ContentLockup and two buttons beside the team's Rule card, which stands under them below lg.",
      },
    },
  },
  argTypes: {
    title: {
      control: { type: "text" },
      description: "The main title text",
    },
    subtitle: {
      control: { type: "text" },
      description: "The subtitle text",
    },
    description: {
      control: { type: "text" },
      description: "The description text",
    },
  },
  tags: ["autodocs"],
};

export const Default = {
  args: home.heroBanner,
  parameters: {
    docs: {
      description: {
        story:
          "The hero with the words of the Home page.",
      },
    },
  },
};

export const WithFinishedRule = {
  args: {
    ...home.heroBanner,
    notice: (
      <RuleInThisBrowser
        rule={{ id: "example", title: "Oak Street Community Garden" }}
        description={home.ruleInThisBrowser.description}
        openLabel={home.ruleInThisBrowser.openButton}
      />
    ),
  },
  parameters: {
    docs: {
      description: {
        story:
          "Home for someone who finished a Rule without logging in. From lg the headline stays where it is.",
      },
    },
  },
};
