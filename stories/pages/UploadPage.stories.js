import { CommunityLogoUploadProvider } from "../../app/(app)/create/context/CommunityLogoUploadContext";
import { CommunityUploadScreen } from "../../app/(app)/create/screens/upload/CommunityUploadScreen";

export default {
  title: "Pages/Create Flow/Community upload",
  component: CommunityUploadScreen,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <CommunityLogoUploadProvider>
        <Story />
      </CommunityLogoUploadProvider>
    ),
  ],
};

export const Default = {};
