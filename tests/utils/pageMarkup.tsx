import { renderToStaticMarkup } from "react-dom/server";
import type { ReactElement } from "react";
import { MessagesProvider } from "../../app/contexts/MessagesContext";
import messages from "../../messages/en/index";

/** The HTML of a server page, with the words the root layout provides. */
export function pageMarkup(page: ReactElement): string {
  return renderToStaticMarkup(
    <MessagesProvider messages={messages}>{page}</MessagesProvider>,
  );
}
