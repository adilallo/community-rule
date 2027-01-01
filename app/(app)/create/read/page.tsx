import type { Metadata } from "next";
import messages from "../../../../messages/en/index";
import { routeMetadata } from "../../../../lib/siteMetadata";
import { ReadRuleScreen } from "../screens/review/ReadRuleScreen";
import { CREATE_ROUTES } from "../utils/createFlowPaths";

export const metadata: Metadata = routeMetadata(CREATE_ROUTES.readRule, {
  title: messages.metadata.create.title,
});

/** "Read the whole Rule" from Review. */
export default function ReadRulePage() {
  return <ReadRuleScreen />;
}
