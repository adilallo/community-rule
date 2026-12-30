import common from "./common.json";
import heroBanner from "./components/heroBanner.json";
import cardSteps from "./components/cardSteps.json";
import askOrganizer from "./components/askOrganizer.json";
import featureGrid from "./components/featureGrid.json";
import footer from "./components/footer.json";
import header from "./components/header.json";
import homeHeader from "./components/homeHeader.json";
import languageSwitcher from "./components/languageSwitcher.json";
import quoteBlock from "./components/quoteBlock.json";
import ruleCard from "./components/ruleCard.json";
import ruleStack from "./components/ruleStack.json";
import webVitalsDashboard from "./components/webVitalsDashboard.json";
import controlsChrome from "./components/controlsChrome.json";
import logoUpload from "./components/logoUpload.json";
import logoWall from "./components/logoWall.json";
import topNav from "./components/topNav.json";
import draftQuestion from "./components/draftQuestion.json";
import home from "./pages/home.json";
import templates from "./pages/templates.json";
import learn from "./pages/learn.json";
import about from "./pages/about.json";
import workshops from "./pages/workshops.json";
import workshopInquiries from "./pages/workshopInquiries.json";
import ruleCounts from "./pages/ruleCounts.json";
import weeklyCounts from "./pages/weeklyCounts.json";
import useCases from "./pages/useCases.json";
import useCasesDetail from "./pages/useCasesDetail.json";
import useCasesCompletedRules from "./pages/useCasesCompletedRules.json";
import useCasesCompletedRule from "./pages/useCasesCompletedRule.json";
import howItWorks from "./pages/howItWorks.json";
import kit from "./pages/kit.json";
import siteMap from "./pages/siteMap.json";
import press from "./pages/press.json";
import privacy from "./pages/privacy.json";
import terms from "./pages/terms.json";
import cookies from "./pages/cookies.json";
import monitor from "./pages/monitor.json";
import login from "./pages/login.json";
import profile from "./pages/profile.json";
import blogPost from "./pages/blogPost.json";
import notFoundPage from "./pages/notFoundPage.json";
import ruleDetail from "./pages/ruleDetail.json";
import invite from "./pages/invite.json";
import deletedRuleCopy from "./deletedRuleCopy.json";
import navigation from "./navigation.json";
import metadata from "./metadata.json";
import modalsShare from "./modals/share.json";
import modalsShareGuest from "./modals/shareGuest.json";
import modalsRecordAgreement from "./modals/recordAgreement.json";
import modalsMakeACopy from "./modals/makeACopy.json";
import modalsDeleteAccount from "./modals/deleteAccount.json";
import modalsPopoverExport from "./modals/popoverExport.json";
import modalsAskOrganizerInquiry from "./modals/askOrganizerInquiry.json";

// create – stage 1: community
import createInformational from "./create/community/informational.json";
import createCommunityName from "./create/community/communityName.json";
import createCommunityStructure from "./create/community/communityStructure.json";
import createCommunityContext from "./create/community/communityContext.json";
import createCommunityPlace from "./create/community/communityPlace.json";
import createCommunitySize from "./create/community/communitySize.json";
import createSetupQuestions from "./create/community/setupQuestions.json";
import createCommunityUpload from "./create/community/communityUpload.json";
import createCommunitySave from "./create/community/communitySave.json";
import createReview from "./create/community/review.json";

// create – stage 2: customRule
import createCoreValues from "./create/customRule/coreValues.json";
import createCommunication from "./create/customRule/communication.json";
import createMembership from "./create/customRule/membership.json";
import createDecisionApproaches from "./create/customRule/decisionApproaches.json";
import createConflictManagement from "./create/customRule/conflictManagement.json";
import createCustomMethodCardWizard from "./create/customRule/customMethodCardWizard.json";
import createModalKebabMenu from "./create/customRule/modalKebabMenu.json";
import createCardDialog from "./create/customRule/cardDialog.json";
import createRecommendations from "./create/customRule/recommendations.json";
import createPartHelp from "./create/customRule/partHelp.json";
import createConsensusPicker from "./create/customRule/consensusPicker.json";

// create – stage 3: reviewAndComplete
import createConfirmStakeholders from "./create/reviewAndComplete/confirmStakeholders.json";
import createFinalReview from "./create/reviewAndComplete/finalReview.json";
import createCompleted from "./create/reviewAndComplete/completed.json";
import createPublish from "./create/reviewAndComplete/publish.json";
import createExport from "./create/export.json";

// create – cross-cutting (chrome + layout-shell strings)
import createFooter from "./create/footer.json";
import createTopNav from "./create/topNav.json";
import createDraftHydration from "./create/draftHydration.json";
import createTemplateReview from "./create/templateReview.json";
import createTemplateCustomize from "./create/templateCustomize.json";
import createUpload from "./create/upload.json";
import createDraftField from "./create/draftField.json";

export default {
  common,
  heroBanner,
  cardSteps,
  askOrganizer,
  featureGrid,
  footer,
  header,
  homeHeader,
  languageSwitcher,
  quoteBlock,
  ruleCard,
  ruleStack,
  webVitalsDashboard,
  controlsChrome,
  logoUpload,
  logoWall,
  topNav,
  draftQuestion,
  pages: {
    home,
    templates,
    learn,
    about,
    workshops,
    workshopInquiries,
    ruleCounts,
    weeklyCounts,
    useCases,
    useCasesDetail,
    useCasesCompletedRules,
    useCasesCompletedRule,
    howItWorks,
    kit,
    siteMap,
    press,
    privacy,
    terms,
    cookies,
    monitor,
    login,
    profile,
    blogPost,
    notFoundPage,
    ruleDetail,
    invite,
  },
  create: {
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
  },
  deletedRuleCopy,
  navigation,
  metadata,
  modals: {
    share: modalsShare,
    shareGuest: modalsShareGuest,
    recordAgreement: modalsRecordAgreement,
    makeACopy: modalsMakeACopy,
    deleteAccount: modalsDeleteAccount,
    popoverExport: modalsPopoverExport,
    askOrganizerInquiry: modalsAskOrganizerInquiry,
  },
};
