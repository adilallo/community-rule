import type { Metadata } from "next";
import messages from "../../../../messages/en/index";
import {
  inviteVerifyPath,
  isWholeLinkToken,
} from "../../../../lib/create/confirmLinkPaths";
import {
  INVITE_COPY_QUERY,
  INVITE_COPY_VALUE,
} from "../../../../lib/create/invitePaths";
import { NO_INDEX_ROBOTS, routeMetadata } from "../../../../lib/siteMetadata";
import { ConfirmLinkScreen } from "../../_components/ConfirmLinkScreen";

const copy = messages.pages.invite;

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function readToken(searchParams: PageProps["searchParams"]) {
  const { token } = await searchParams;
  return typeof token === "string" ? token : "";
}

export async function generateMetadata({
  searchParams,
}: PageProps): Promise<Metadata> {
  return routeMetadata("/invite/confirm", {
    title: isWholeLinkToken(await readToken(searchParams))
      ? copy.confirmTitle
      : copy.confirmMissingTitle,
    description: messages.metadata.inviteConfirm.description,
    robots: NO_INDEX_ROBOTS,
  });
}

export default async function InviteConfirmPage({ searchParams }: PageProps) {
  const token = await readToken(searchParams);
  const opensCopy =
    (await searchParams)[INVITE_COPY_QUERY] === INVITE_COPY_VALUE;

  return (
    <ConfirmLinkScreen
      title={copy.confirmTitle}
      description={copy.confirmDescription}
      buttonLabel={copy.confirmButton}
      action={inviteVerifyPath(token, { copy: opensCopy })}
      token={token}
      backHref="/"
      backLabel={copy.confirmBackToHome}
      missingTitle={copy.confirmMissingTitle}
      missingDescription={copy.confirmMissingDescription}
      missingHref="/"
      missingButtonLabel={copy.backToHome}
    />
  );
}
