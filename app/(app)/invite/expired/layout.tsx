import type { Metadata } from "next";
import type { ReactNode } from "react";
import messages from "../../../../messages/en/index";
import { NO_INDEX_ROBOTS, routeMetadata } from "../../../../lib/siteMetadata";

export const metadata: Metadata = routeMetadata("/invite/expired", {
  title: messages.metadata.inviteExpired.title,
  description: messages.metadata.inviteExpired.description,
  robots: NO_INDEX_ROBOTS,
});

export default function ExpiredInviteLayout({
  children,
}: {
  children: ReactNode;
}) {
  return children;
}
