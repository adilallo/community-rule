import Footer from "./Footer";
import { isPrivacyPolicyEnabled } from "../../../lib/privacyPolicyEnabled";
import { getRequestSiteOrigin } from "../../../lib/requestSiteOrigin";

/** Footer JSON-LD uses the request origin, same host as the page canonical. */
export default async function FooterWithOrigin() {
  const siteOrigin = await getRequestSiteOrigin();
  return (
    <Footer
      siteOrigin={siteOrigin}
      privacyEnabled={isPrivacyPolicyEnabled()}
    />
  );
}
