import HeaderLockup from "../../app/components/type/HeaderLockup";
import {
  HEADER_LOCKUP_JUSTIFICATION_OPTIONS,
  HEADER_LOCKUP_SIZE_OPTIONS,
} from "../../lib/propNormalization";

export default {
  title: "Components/Type/HeaderLockup",
  component: HeaderLockup,
  parameters: {
    layout: "centered",
  },
  argTypes: {
    justification: {
      control: { type: "select" },
      options: [...HEADER_LOCKUP_JUSTIFICATION_OPTIONS],
    },
    size: {
      control: { type: "select" },
      options: [...HEADER_LOCKUP_SIZE_OPTIONS],
    },
  },
};

export const Default = {
  args: {
    title: "How CommunityRule helps groups like yours",
    description:
      "This flow will give you recommendations to improve your community and help you put together a proposal for your group to consider.",
    justification: "left",
    size: "L",
  },
};

export const SizeM = {
  args: {
    title: "What is your community called?",
    description: "This will be the name of your community",
    justification: "left",
    size: "M",
  },
};

export const SizeS = {
  args: {
    title: "What is your community called?",
    description: "This will be the name of your community",
    justification: "left",
    size: "S",
  },
};

export const Centered = {
  args: {
    title: "How should conflicts be resolved?",
    description: "You can also combine or add new approaches to the list",
    justification: "centered",
    size: "L",
  },
};

export const WithoutDescription = {
  args: {
    title: "Simple header without description",
    justification: "left",
    size: "L",
  },
};
