import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import messages from "../../../messages/en/index";
import { isDatabaseConfigured } from "../../../lib/server/env";
import { getSessionUser } from "../../../lib/server/session";
import { routeMetadata } from "../../../lib/siteMetadata";
import MonitorPageContent from "./MonitorPageContent";

export const metadata: Metadata = routeMetadata("/monitor", {
  title: messages.metadata.monitor.title,
  description: messages.metadata.monitor.description,
});

export default async function MonitorPage() {
  if (!isDatabaseConfigured()) {
    notFound();
  }
  let user = null;
  try {
    user = await getSessionUser();
  } catch {
    user = null;
  }
  if (!user) {
    redirect("/login?next=/monitor");
  }
  return <MonitorPageContent />;
}
