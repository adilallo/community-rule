import type { Metadata } from "next";
import { AppMain } from "../_components/AppMain";
import messages from "../../../messages/en/index";
import { NO_INDEX_ROBOTS, routeMetadata } from "../../../lib/siteMetadata";

export const metadata: Metadata = routeMetadata("/login", {
  title: {
    default: messages.metadata.login.title,
    // A plain title here would stop the site name reaching the pages below.
    template: messages.metadata.titleTemplate,
  },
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
