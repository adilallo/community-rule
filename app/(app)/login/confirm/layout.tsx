import type { Metadata } from "next";
import messages from "../../../../messages/en/index";
import { NO_INDEX_ROBOTS, routeMetadata } from "../../../../lib/siteMetadata";

export const metadata: Metadata = routeMetadata("/login/confirm", {
  title: messages.metadata.loginConfirm.title,
  description: messages.metadata.loginConfirm.description,
  robots: NO_INDEX_ROBOTS,
});

export default function LoginConfirmLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
