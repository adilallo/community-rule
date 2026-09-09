import type { Metadata } from "next";
import messages from "../../../messages/en/index";
import { NO_INDEX_ROBOTS, routeMetadata } from "../../../lib/siteMetadata";

export const metadata: Metadata = routeMetadata("/login", {
  title: messages.metadata.login.title,
  robots: NO_INDEX_ROBOTS,
});

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
