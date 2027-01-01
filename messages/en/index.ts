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
import archivedRule from "./pages/archivedRule.json";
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
import create from "./create/index";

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
    archivedRule,
    ruleDetail,
    invite,
  },
  create,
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
