import type { Metadata } from "next";
import messages from "../../../messages/en/index";
import { routeMetadata } from "../../../lib/siteMetadata";
import MonitorPageContent from "./MonitorPageContent";

export const metadata: Metadata = routeMetadata("/monitor", {
  title: messages.metadata.monitor.title,
  description: messages.metadata.monitor.description,
});

export default function MonitorPage() {
  return <MonitorPageContent />;
}
