import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import messages from "../../../messages/en/index";
import { isDatabaseConfigured } from "../../../lib/server/env";
import { isRuleAdmin } from "../../../lib/server/ruleAdmins";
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
  if (!isRuleAdmin(user)) {
    const copy = messages.pages.monitor;
    return (
      <section className="mx-auto flex w-full max-w-md flex-col gap-4 px-6 py-16">
        <h1 className="x-large-heading text-[var(--color-content-default-primary)]">
          {copy.title}
        </h1>
        <p className="medium-paragraph">{copy.forbidden}</p>
      </section>
    );
  }
  return <MonitorPageContent />;
}
