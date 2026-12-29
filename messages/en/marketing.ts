/**
 * Marketing-scoped message bundle: every namespace from `./index` EXCEPT the
 * bulk of the `create.*` subtree. That subtree is ~41 KB gzipped — the
 * largest single contributor to per-route HTML size — and wizard copy is
 * only used inside `(app)/create/*`.
 *
 * Two `create.*` files are here: `topNav`, for the case-study completed rule,
 * and `modalKebabMenu`, whose words `useAskBeforeClosing` reads. Any other
 * `create.*` key falls back to the dotted path in `getTranslation`, and throws
 * when read as an object.
 *
 * Keep this in sync with new entries added to `./index` (excluding wizard
 * `create/` files other than those two).
 * See `docs/perf/next16-eval.md` for measurement context.
 */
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
import blogPost from "./pages/blogPost.json";
import about from "./pages/about.json";
import workshops from "./pages/workshops.json";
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
import notFoundPage from "./pages/notFoundPage.json";
import ruleDetail from "./pages/ruleDetail.json";
import navigation from "./navigation.json";
import metadata from "./metadata.json";
import modalsShare from "./modals/share.json";
import modalsMakeACopy from "./modals/makeACopy.json";
import modalsPopoverExport from "./modals/popoverExport.json";
import modalsAskOrganizerInquiry from "./modals/askOrganizerInquiry.json";
import createTopNav from "./create/topNav.json";
import createModalKebabMenu from "./create/customRule/modalKebabMenu.json";
import type messages from "./index";

const marketingMessages = {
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
    blogPost,
    about,
    workshops,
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
    notFoundPage,
    ruleDetail,
  },
  navigation,
  metadata,
  modals: {
    share: modalsShare,
    makeACopy: modalsMakeACopy,
    popoverExport: modalsPopoverExport,
    askOrganizerInquiry: modalsAskOrganizerInquiry,
  },
  create: {
    topNav: createTopNav,
    customRule: { modalKebabMenu: createModalKebabMenu },
  },
};

// Cast to the full shape so it satisfies `typeof import("./index").default`
// at the MessagesProvider boundary, so the type also has the `create.*` keys
// that are missing at runtime.
export default marketingMessages as typeof messages;

