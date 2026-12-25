import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppMain } from "../_components/AppMain";
import messages from "../../../messages/en/index";
import { NO_INDEX_ROBOTS, routeMetadata } from "../../../lib/siteMetadata";

export const metadata: Metadata = routeMetadata("/invite", {
  title: messages.metadata.invite.title,
  description: messages.metadata.invite.description,
  robots: NO_INDEX_ROBOTS,
});

export default function InviteLayout({ children }: { children: ReactNode }) {
  return <AppMain>{children}</AppMain>;
}
