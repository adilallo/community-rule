import { ASK_ORGANIZER_PALETTE_OPTIONS } from "../../lib/propNormalization";
import AskOrganizer from "../../app/components/sections/AskOrganizer";

export default {
  title: "Components/Sections/AskOrganizer",
  component: AskOrganizer,
  parameters: {
    docs: {
      description: {
        component:
          "The AskOrganizer component provides clear pathways for user inquiries. This component serves as a conversion point throughout the platform.",
      },
    },
  },
  argTypes: {
    title: {
      control: "text",
      description: "The main title for the ask organizer section",
    },
    subtitle: {
      control: "text",
      description: "The subtitle text",
    },
    description: {
      control: "text",
      description: "Additional description text",
    },
    buttonText: {
      control: "text",
      description: "Text for the call-to-action button",
    },
    palette: {
      control: { type: "select" },
      options: [...ASK_ORGANIZER_PALETTE_OPTIONS],
      description: "`default` for dark surfaces, `inverse` for light ones",
    },
    onContactClick: {
      action: "contact clicked",
      description: "Analytics callback for contact button clicks",
    },
  },
};

export const Default = {
  args: {
    title: "Still have questions?",
    subtitle: "Get answers from an experienced organizer",
    buttonText: "Ask an organizer",
    onContactClick: (data) => console.log("Contact clicked:", data),
  },
};

export const Inverse = {
  args: { ...Default.args, palette: "inverse" },
  decorators: [
    (Story) => (
      <div className="w-full bg-[var(--color-surface-invert-brand-lavender)]">
        <Story />
      </div>
    ),
  ],
};
