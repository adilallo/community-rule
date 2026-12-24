import type { Metadata } from "next";
import messages from "../../../../messages/en/index";
import {
  emailChangeVerifyPath,
  isWholeLinkToken,
} from "../../../../lib/create/confirmLinkPaths";
import { NO_INDEX_ROBOTS, routeMetadata } from "../../../../lib/siteMetadata";
import { ConfirmLinkScreen } from "../../_components/ConfirmLinkScreen";

const copy = messages.pages.profile;
const loginCopy = messages.pages.login;

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function copyWithoutLink(error: string | string[] | undefined): {
  title: string;
  description: string;
} {
  switch (error) {
    case "email_change_invalid":
    case "email_change_expired":
      return {
        title: copy.emailChangeSpentTitle,
        description: copy.emailChangeSpentDescription,
      };
    case "email_change_taken":
      return {
        title: copy.emailChangeSpentTitle,
        description: copy.emailChangeVerifyTaken,
      };
    case "email_change_server":
      return {
        title: copy.emailChangeConfirmTitle,
        description: loginCopy.errors.serverError,
      };
    default:
      return {
        title: copy.emailChangeConfirmMissingTitle,
        description: copy.emailChangeConfirmMissingDescription,
      };
  }
}

async function readQuery(searchParams: PageProps["searchParams"]) {
  const { token, error } = await searchParams;
  return {
    token: typeof token === "string" ? token : "",
    withoutLink: copyWithoutLink(error),
  };
}

export async function generateMetadata({
  searchParams,
}: PageProps): Promise<Metadata> {
  const { token, withoutLink } = await readQuery(searchParams);
  return routeMetadata("/email-change/confirm", {
    title: isWholeLinkToken(token)
      ? copy.emailChangeConfirmTitle
      : withoutLink.title,
    description: messages.metadata.emailChangeConfirm.description,
    robots: NO_INDEX_ROBOTS,
  });
}

export default async function EmailChangeConfirmPage({
  searchParams,
}: PageProps) {
  const { token, withoutLink } = await readQuery(searchParams);

  return (
    <ConfirmLinkScreen
      title={copy.emailChangeConfirmTitle}
      description={copy.emailChangeConfirmDescription}
      buttonLabel={copy.emailChangeConfirmButton}
      action={emailChangeVerifyPath(token)}
      token={token}
      backHref="/"
      backLabel={loginCopy.backToHome}
      missingTitle={withoutLink.title}
      missingDescription={withoutLink.description}
      missingHref="/profile"
      missingButtonLabel={copy.emailChangeConfirmMissingButton}
    />
  );
}
