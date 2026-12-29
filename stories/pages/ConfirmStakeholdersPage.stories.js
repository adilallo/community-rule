import { ConfirmStakeholdersScreen } from "../../app/(app)/create/screens/select/ConfirmStakeholdersScreen";

export default {
  title: "Pages/Create Flow/Invite your members",
  component: ConfirmStakeholdersScreen,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "Invite people to read the Rule after final review. What people will see, the email field and the list in one column; Message to everyone under the title from 1024, under the list below it.",
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Story />
      </div>
    ),
  ],
  tags: ["autodocs"],
};

export const Desktop = {
  parameters: {
    viewport: { defaultViewport: "desktop" },
  },
};

export const Mobile = {
  parameters: {
    viewport: { defaultViewport: "mobile1" },
  },
};
