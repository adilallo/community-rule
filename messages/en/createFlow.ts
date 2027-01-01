/**
 * The words the create flow reads in the browser. They are part of its scripts
 * (`CreateFlowMessagesProvider`), which already hold the card library, instead
 * of being sent a second time inside every page. Files of the create flow that
 * read words without `useMessages()` import this file too: the full `./index`
 * would bring the texts of every other page along.
 *
 * Not cast to the full shape, so `tsc` finds a missing key for those files.
 * For the readers of `useMessages()`, `tests/unit/appMessages.test.ts` does.
 */
import common from "./common.json";
import footer from "./components/footer.json";
import header from "./components/header.json";
import homeHeader from "./components/homeHeader.json";
import ruleCard from "./components/ruleCard.json";
import controlsChrome from "./components/controlsChrome.json";
import logoUpload from "./components/logoUpload.json";
import draftQuestion from "./components/draftQuestion.json";
import templates from "./pages/templates.json";
import login from "./pages/login.json";
import profile from "./pages/profile.json";
import navigation from "./navigation.json";
import modalsShare from "./modals/share.json";
import modalsShareGuest from "./modals/shareGuest.json";
import modalsRecordAgreement from "./modals/recordAgreement.json";
import modalsPopoverExport from "./modals/popoverExport.json";
import create from "./create/index";

export default {
  common,
  footer,
  header,
  homeHeader,
  ruleCard,
  controlsChrome,
  logoUpload,
  draftQuestion,
  pages: {
    templates,
    login,
    profile,
  },
  navigation,
  modals: {
    share: modalsShare,
    shareGuest: modalsShareGuest,
    recordAgreement: modalsRecordAgreement,
    popoverExport: modalsPopoverExport,
  },
  create,
};
