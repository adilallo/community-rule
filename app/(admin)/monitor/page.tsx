import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import messages from "../../../messages/en/index";
import { isDatabaseConfigured } from "../../../lib/server/env";
import { isRuleAdmin } from "../../../lib/server/ruleAdmins";
import { getSessionUser } from "../../../lib/server/session";
import { NOT_FOUND_METADATA, routeMetadata } from "../../../lib/siteMetadata";
import MonitorPageContent from "./MonitorPageContent";

export function generateMetadata(): Metadata {
  if (!isDatabaseConfigured()) return NOT_FOUND_METADATA;
  return routeMetadata("/monitor", {
    title: messages.metadata.monitor.title,
    description: messages.metadata.monitor.description,
  });
}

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
  if (!isRuleAdmin(user)) {
    const copy = messages.pages.monitor;
    return (
      <section className="page-container section-space flex flex-col gap-4">
        <h1 className="x-large-heading text-[var(--color-content-default-primary)]">
          {copy.title}
        </h1>
        <p className="medium-paragraph">{copy.forbidden}</p>
      </section>
    );
  }
  return <MonitorPageContent />;
}
