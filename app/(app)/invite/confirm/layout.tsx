import type { Metadata } from "next";
import type { ReactNode } from "react";
import messages from "../../../../messages/en/index";
import { NO_INDEX_ROBOTS, routeMetadata } from "../../../../lib/siteMetadata";

export const metadata: Metadata = routeMetadata("/invite/confirm", {
  title: messages.metadata.inviteConfirm.title,
  description: messages.metadata.inviteConfirm.description,
  robots: NO_INDEX_ROBOTS,
});

export default function InviteConfirmLayout({
  children,
}: {
  children: ReactNode;
}) {
  return children;
}
