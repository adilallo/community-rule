/**
 * The namespaces from `./index` that browser components read on Log in, the
 * confirm and invite pages, Profile, and the error and "not found" pages. All
 * of it is sent with every page under `app/(app)`, so words only the server
 * reads stay out. The create flow reads `./createFlow` instead.
 *
 * `tests/unit/appMessages.test.ts` fails when a page misses its words, or when
 * words are sent that no page reads.
 */
import common from "./common.json";
import footer from "./components/footer.json";
import header from "./components/header.json";
import homeHeader from "./components/homeHeader.json";
import ruleCard from "./components/ruleCard.json";
import controlsChrome from "./components/controlsChrome.json";
import logoUpload from "./components/logoUpload.json";
import login from "./pages/login.json";
import profile from "./pages/profile.json";
import notFoundPage from "./pages/notFoundPage.json";
import ruleDetail from "./pages/ruleDetail.json";
import invite from "./pages/invite.json";
import navigation from "./navigation.json";
import modalsShare from "./modals/share.json";
import modalsMakeACopy from "./modals/makeACopy.json";
import modalsDeleteAccount from "./modals/deleteAccount.json";
import createCompleted from "./create/reviewAndComplete/completed.json";
import createModalKebabMenu from "./create/customRule/modalKebabMenu.json";
import type messages from "./index";

const appMessages = {
  common,
  footer,
  header,
  homeHeader,
  ruleCard,
  controlsChrome,
  logoUpload,
  pages: {
    login,
    profile,
    notFoundPage,
    ruleDetail,
    invite,
  },
  navigation,
  modals: {
    share: modalsShare,
    makeACopy: modalsMakeACopy,
    deleteAccount: modalsDeleteAccount,
  },
  create: {
    customRule: { modalKebabMenu: createModalKebabMenu },
    reviewAndComplete: { completed: createCompleted },
  },
};

// Cast to the full shape for the MessagesProvider, so the type also has the
// keys that are missing at runtime.
export default appMessages as unknown as typeof messages;
