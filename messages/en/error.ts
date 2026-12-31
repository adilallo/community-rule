/**
 * The few strings `app/global-error.tsx` shows. Every route loads that page's
 * code, so importing `./index` or `./marketing` here would add the site's whole
 * text to each one.
 */
import controlsChrome from "./components/controlsChrome.json";
import share from "./modals/share.json";
import login from "./pages/login.json";
import notFoundPage from "./pages/notFoundPage.json";
import type messages from "./index";

const errorMessages = {
  controlsChrome,
  modals: { share },
  pages: { login, notFoundPage },
};

export default errorMessages as unknown as typeof messages;
