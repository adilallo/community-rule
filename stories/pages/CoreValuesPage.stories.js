import { CoreValuesSelectScreen } from "../../app/(app)/create/screens/select/CoreValuesSelectScreen";
import { CREATE_FLOW_ANONYMOUS_KEY } from "../../app/(app)/create/utils/anonymousDraftStorage";

export default {
  title: "Pages/Create Flow/Core values",
  component: CoreValuesSelectScreen,
  parameters: { layout: "fullscreen" },
};

export const Default = {};

export const SuggestedForMutualAid = {
  beforeEach: () =>
    localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({
        selectedOrganizationTypeIds: ["mutualAid"],
        selectedCommunitySizeIds: ["sixteenToFifty"],
      }),
    ),
};
