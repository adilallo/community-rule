/**
 * Marketing-scoped message bundle: the namespaces from `./index` that browser
 * components read on a marketing page. All of it is sent with every one of
 * those pages, so words only the server reads stay out.
 *
 * Two `create.*` files are here: `topNav`, for the case-study completed rule,
 * and `modalKebabMenu`, whose words `useAskBeforeClosing` reads. A key that
 * is not here falls back to the dotted path in `getTranslation`, and throws
 * when read as an object.
 *
 * `tests/unit/marketingMessages.test.ts` fails when a page misses its words, or
 * when words are sent that no page reads.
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
import ruleCard from "./components/ruleCard.json";
import controlsChrome from "./components/controlsChrome.json";
import logoUpload from "./components/logoUpload.json";
import logoWall from "./components/logoWall.json";
import home from "./pages/home.json";
import templates from "./pages/templates.json";
import blogPost from "./pages/blogPost.json";
import about from "./pages/about.json";
import workshops from "./pages/workshops.json";
import useCasesCompletedRule from "./pages/useCasesCompletedRule.json";
import login from "./pages/login.json";
import profile from "./pages/profile.json";
import notFoundPage from "./pages/notFoundPage.json";
import ruleDetail from "./pages/ruleDetail.json";
import navigation from "./navigation.json";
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
  ruleCard,
  controlsChrome,
  logoUpload,
  logoWall,
  pages: {
    home,
    templates,
    blogPost,
    about,
    workshops,
    useCasesCompletedRule,
    login,
    profile,
    notFoundPage,
    ruleDetail,
  },
  navigation,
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
// at the MessagesProvider boundary, so the type also has the keys that are
// missing at runtime.
export default marketingMessages as typeof messages;

