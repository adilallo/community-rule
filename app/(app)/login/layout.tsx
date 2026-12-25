import type { Metadata } from "next";
import { AppMain } from "../_components/AppMain";
import messages from "../../../messages/en/index";
import { NO_INDEX_ROBOTS, routeMetadata } from "../../../lib/siteMetadata";

export const metadata: Metadata = routeMetadata("/login", {
  title: messages.metadata.login.title,
  description: messages.metadata.login.description,
  robots: NO_INDEX_ROBOTS,
});

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppMain>{children}</AppMain>;
}
