// stage 1: community
import createInformational from "./community/informational.json";
import createCommunityName from "./community/communityName.json";
import createCommunityStructure from "./community/communityStructure.json";
import createCommunityContext from "./community/communityContext.json";
import createCommunityPlace from "./community/communityPlace.json";
import createCommunitySize from "./community/communitySize.json";
import createSetupQuestions from "./community/setupQuestions.json";
import createCommunityUpload from "./community/communityUpload.json";
import createCommunitySave from "./community/communitySave.json";
import createReview from "./community/review.json";

// stage 2: customRule
import createCoreValues from "./customRule/coreValues.json";
import createCommunication from "./customRule/communication.json";
import createMembership from "./customRule/membership.json";
import createDecisionApproaches from "./customRule/decisionApproaches.json";
import createConflictManagement from "./customRule/conflictManagement.json";
import createCustomMethodCardWizard from "./customRule/customMethodCardWizard.json";
import createModalKebabMenu from "./customRule/modalKebabMenu.json";
import createCardDialog from "./customRule/cardDialog.json";
import createRecommendations from "./customRule/recommendations.json";
import createPartHelp from "./customRule/partHelp.json";
import createConsensusPicker from "./customRule/consensusPicker.json";

// stage 3: reviewAndComplete
import createConfirmStakeholders from "./reviewAndComplete/confirmStakeholders.json";
import createFinalReview from "./reviewAndComplete/finalReview.json";
import createCompleted from "./reviewAndComplete/completed.json";
import createPublish from "./reviewAndComplete/publish.json";
import createExport from "./export.json";

// cross-cutting (chrome + layout-shell strings)
import createFooter from "./footer.json";
import createTopNav from "./topNav.json";
import createDraftHydration from "./draftHydration.json";
import createTemplateReview from "./templateReview.json";
import createTemplateCustomize from "./templateCustomize.json";
import createUpload from "./upload.json";
import createDraftField from "./draftField.json";

export default {
  community: {
    informational: createInformational,
    communityName: createCommunityName,
    communityStructure: createCommunityStructure,
    communityContext: createCommunityContext,
    communityPlace: createCommunityPlace,
    communitySize: createCommunitySize,
    setupQuestions: createSetupQuestions,
    communityUpload: createCommunityUpload,
    communitySave: createCommunitySave,
    review: createReview,
  },
  customRule: {
    coreValues: createCoreValues,
    communication: createCommunication,
    membership: createMembership,
    decisionApproaches: createDecisionApproaches,
    conflictManagement: createConflictManagement,
    customMethodCardWizard: createCustomMethodCardWizard,
    modalKebabMenu: createModalKebabMenu,
    cardDialog: createCardDialog,
    recommendations: createRecommendations,
    partHelp: createPartHelp,
    consensusPicker: createConsensusPicker,
  },
  reviewAndComplete: {
    confirmStakeholders: createConfirmStakeholders,
    finalReview: createFinalReview,
    completed: createCompleted,
    publish: createPublish,
  },
  footer: createFooter,
  export: createExport,
  topNav: createTopNav,
  draftHydration: createDraftHydration,
  templateReview: createTemplateReview,
  templateCustomize: createTemplateCustomize,
  upload: createUpload,
  draftField: createDraftField,
};
