import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import messages from "../../../../messages/en/index";
import { getRuleReader } from "../../../../lib/server/session";
import { getAcceptedStakeholderInviteView } from "../../../../lib/server/publishedRules";
import {
  communityPossessive,
  inviteRuleCountsSpoken,
} from "../../../../lib/create/ruleInviteCardMeta";
import {
  INVITE_COPY_VALUE,
  invitedRulePath,
} from "../../../../lib/create/invitePaths";
import {
  NOT_FOUND_METADATA,
  routeMetadata,
} from "../../../../lib/siteMetadata";
import { InvitedRuleView } from "../_components/InvitedRuleView";

type PageProps = {
  params: Promise<{ ruleId: string }>;
  searchParams: Promise<{ copy?: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { ruleId } = await params;
  const { user, isInviteSession } = await getRuleReader(ruleId);
  if (!user) {
    return routeMetadata(`/invite/${ruleId}`, {
      title: messages.metadata.invite.title,
    });
  }
  const view = await getAcceptedStakeholderInviteView({
    userId: user.id,
    ruleId,
  });
  if (!view) {
    if (!isInviteSession) return NOT_FOUND_METADATA;
    return routeMetadata(`/invite/${ruleId}`, {
      title: messages.metadata.invite.title,
    });
  }
  const title = `${communityPossessive(view.title)} Rule`;
  return routeMetadata(`/invite/${ruleId}`, {
    title,
    description: view.summary ?? undefined,
    openGraph: { title },
    twitter: { title },
  });
}

export default async function InviteRulePage({
  params,
  searchParams,
}: PageProps) {
  const { ruleId } = await params;
  const query = await searchParams;
  const copy = query.copy === INVITE_COPY_VALUE;
  const loginPath = `/login?next=${encodeURIComponent(invitedRulePath(ruleId, { copy }))}`;
  const { user, isInviteSession } = await getRuleReader(ruleId);
  if (!user) {
    redirect(loginPath);
  }

  const view = await getAcceptedStakeholderInviteView({
    userId: user.id,
    ruleId,
  });
  if (!view) {
    if (isInviteSession) redirect(loginPath);
    notFound();
  }

  return (
    <InvitedRuleView
      ruleId={view.ruleId}
      title={view.title}
      summary={view.summary}
      document={view.document}
      updatedAt={view.updatedAt}
      inviterEmail={view.inviterEmail}
      ownerEmail={view.ownerEmail}
      visibility={view.visibility}
      isBeingDeleted={view.isBeingDeleted}
      agreement={view.agreement}
      viewerEmail={user.email}
      countsSpoken={inviteRuleCountsSpoken(view.document)}
      openCopyDialog={copy}
    />
  );
}
