import { cache } from "react";
import type { Metadata } from "next";
import messages from "../../../../messages/en/index";
import {
  isWholeLinkToken,
  magicLinkVerifyPath,
} from "../../../../lib/create/confirmLinkPaths";
import { NO_INDEX_ROBOTS, routeMetadata } from "../../../../lib/siteMetadata";
import { draftQuestionForLoginLink } from "../../../../lib/server/loginLinkDraft";
import { ConfirmLinkScreen } from "../../_components/ConfirmLinkScreen";

const copy = messages.pages.login;
const question = messages.draftQuestion.loginLink;

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function readToken(searchParams: PageProps["searchParams"]) {
  const { token } = await searchParams;
  return typeof token === "string" ? token : "";
}

/** The title and the page both need it. */
const readQuestion = cache(async (token: string) =>
  isWholeLinkToken(token) ? draftQuestionForLoginLink(token) : null,
);

export async function generateMetadata({
  searchParams,
}: PageProps): Promise<Metadata> {
  const token = await readToken(searchParams);
  let title = copy.confirmMissingTitle;
  if (isWholeLinkToken(token)) {
    title = (await readQuestion(token)) ? question.title : copy.confirmTitle;
  }
  return {
    ...routeMetadata("/login/confirm", {
      title,
      description: messages.metadata.loginConfirm.description,
      robots: NO_INDEX_ROBOTS,
    }),
    // The login layout's own title stops the site name being added below it.
    title: { absolute: messages.metadata.titleTemplate.replace("%s", title) },
  };
}

export default async function LoginConfirmPage({ searchParams }: PageProps) {
  const token = await readToken(searchParams);
  const revision = await readQuestion(token);
  const isDraftGone = (await searchParams).draft === "gone";

  return (
    <ConfirmLinkScreen
      title={revision ? question.title : copy.confirmTitle}
      description={
        revision
          ? question.description
          : isDraftGone
            ? question.gone
            : copy.confirmDescription
      }
      choices={
        revision
          ? [
              {
                label: messages.draftQuestion.keep,
                fields: { draft: "keep", revision },
              },
              {
                label: question.proceed,
                fields: { draft: "replace", revision },
              },
            ]
          : undefined
      }
      buttonLabel={copy.confirmButton}
      action={magicLinkVerifyPath(token)}
      token={token}
      backHref="/"
      backLabel={copy.backToHome}
      missingTitle={copy.confirmMissingTitle}
      missingDescription={copy.confirmMissingDescription}
      missingHref="/login"
      missingButtonLabel={copy.confirmMissingButton}
    />
  );
}
