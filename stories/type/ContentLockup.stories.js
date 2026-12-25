import Button from "../../app/components/buttons/Button";
import Icon from "../../app/components/asset/icon";
import ContentLockup from "../../app/components/type/ContentLockup";
import {
  CONTENT_LOCKUP_PALETTE_OPTIONS,
  CONTENT_LOCKUP_SIZE_OPTIONS,
  CONTENT_LOCKUP_VARIANT_OPTIONS,
} from "../../lib/propNormalization";

const onLavender = (Story) => (
  <div className="bg-[var(--color-surface-invert-brand-lavender)] p-[var(--space-800)]">
    <Story />
  </div>
);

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
    size: {
      control: { type: "select" },
      options: [...CONTENT_LOCKUP_SIZE_OPTIONS],
    },
    palette: {
      control: { type: "select" },
      options: [...CONTENT_LOCKUP_PALETTE_OPTIONS],
    },
    variant: {
      control: { type: "select" },
      options: [undefined, ...CONTENT_LOCKUP_VARIANT_OPTIONS],
    },
    linkText: { control: { type: "text" } },
    linkHref: { control: { type: "text" } },
    linkInline: { control: { type: "boolean" } },
    icon: { control: false },
    buttons: { control: false },
  },
};

const sized = {
  title: "Tools for the parts that get hard",
  description:
    "Every group runs into the same problems. Your community can agree on how to handle them and keep a written record of what it decided.",
  icon: <Icon name="tags" />,
};

export const Small = {
  args: {
    ...sized,
    size: "S",
    buttons: (
      <Button size="small" href="#">
        Create a CommunityRule
      </Button>
    ),
  },
};

export const Medium = {
  args: {
    ...sized,
    size: "M",
    buttons: (
      <Button size="medium" href="#">
        Create a CommunityRule
      </Button>
    ),
  },
};

export const Large = {
  args: {
    ...sized,
    size: "L",
    buttons: (
      <Button size="large" href="#">
        Create a CommunityRule
      </Button>
    ),
  },
};

export const Inverse = {
  args: {
    ...sized,
    palette: "inverse",
    buttons: (
      <Button palette="inverse" size="medium" href="#">
        Create a CommunityRule
      </Button>
    ),
  },
  decorators: [onLavender],
};

export const WithLink = {
  args: {
    title: sized.title,
    subtitle: sized.description,
    size: "S",
    linkText: "Explore the toolkit",
    linkHref: "/learn",
  },
};

export const Hero = {
  args: {
    title: "Collaborate",
    subtitle: "with clarity",
    description:
      "Help your community make important decisions in a way that reflects its unique values.",
    variant: "hero",
    buttons: (
      <Button palette="inverse" size="large" href="#">
        Learn how CommunityRule works
      </Button>
    ),
  },
  decorators: [onLavender],
};

export const Ask = {
  args: {
    title: "Still have questions?",
    subtitle: "Get answers from an experienced organizer",
    variant: "ask",
  },
};

export const AskInverse = {
  args: { ...Ask.args, palette: "inverse" },
  decorators: [onLavender],
};
