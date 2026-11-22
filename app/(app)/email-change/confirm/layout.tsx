import type { Metadata } from "next";
import type { ReactNode } from "react";
import messages from "../../../../messages/en/index";
import { NO_INDEX_ROBOTS, routeMetadata } from "../../../../lib/siteMetadata";

export const metadata: Metadata = routeMetadata("/email-change/confirm", {
  title: messages.metadata.emailChangeConfirm.title,
  description: messages.metadata.emailChangeConfirm.description,
  robots: NO_INDEX_ROBOTS,
});

export default function EmailChangeConfirmLayout({
  children,
}: {
  children: ReactNode;
}) {
  return children;
}
