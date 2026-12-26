import ButtonError from "../../app/components/buttons/ButtonError";
import askOrganizer from "../../messages/en/modals/askOrganizerInquiry.json";

export default {
  title: "Components/Buttons/ButtonError",
  component: ButtonError,
  parameters: { layout: "centered" },
  argTypes: {
    error: {
      control: "text",
      description: "Plain red words, or null for the empty line",
    },
  },
  tags: ["autodocs"],
};

export const Default = {
  args: { error: askOrganizer.sendFailed },
};

export const Empty = {
  args: { error: null },
};
