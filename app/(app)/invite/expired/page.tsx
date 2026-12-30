import type { Metadata } from "next";
import { cache } from "react";
import messages from "../../../../messages/en/index";
import { logger } from "../../../../lib/logger";
import { prisma } from "../../../../lib/server/db";
import { isInviteToDeletedRule } from "../../../../lib/server/deletedRuleInvites";
import { isDatabaseConfigured } from "../../../../lib/server/env";
import { NO_INDEX_ROBOTS, routeMetadata } from "../../../../lib/siteMetadata";
import { ExpiredInviteScreen } from "../_components/ExpiredInviteScreen";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** A failed lookup shows the page for an expired link, which can still help. */
const lookUp = cache(async (token: string): Promise<boolean> => {
  if (!isDatabaseConfigured()) return false;
  try {
    return await isInviteToDeletedRule(prisma, token);
  } catch (err) {
    logger.error({
      scope: "invite.expired",
      message: err instanceof Error ? err.message : "failed",
    });
    return false;
  }
});

async function wasRuleDeleted(
  searchParams: PageProps["searchParams"],
): Promise<boolean> {
  const { token } = await searchParams;
  return typeof token === "string" && lookUp(token);
}

export async function generateMetadata({
  searchParams,
}: PageProps): Promise<Metadata> {
  const copy = (await wasRuleDeleted(searchParams))
    ? {
        title: messages.pages.invite.deletedTitle,
        description: messages.pages.invite.deletedDescription,
      }
    : messages.metadata.inviteExpired;
  return routeMetadata("/invite/expired", {
    title: copy.title,
    description: copy.description,
    robots: NO_INDEX_ROBOTS,
  });
}

export default async function ExpiredInvitePage({ searchParams }: PageProps) {
  return (
    <ExpiredInviteScreen ruleDeleted={await wasRuleDeleted(searchParams)} />
  );
}
