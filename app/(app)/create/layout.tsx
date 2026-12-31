import type { Metadata } from "next";
import type { ReactNode } from "react";
import CreateFlowLayoutGate from "./CreateFlowLayoutGate";
import messages from "../../../messages/en/index";
import { routeMetadata } from "../../../lib/siteMetadata";

export const metadata: Metadata = routeMetadata("/create", {
  title: {
    default: messages.metadata.create.title,
    // A plain title here would stop the site name reaching the pages below.
    template: messages.metadata.titleTemplate,
  },
  description: messages.metadata.create.description,
});

export default function CreateFlowLayout({ children }: { children: ReactNode }) {
  return <CreateFlowLayoutGate>{children}</CreateFlowLayoutGate>;
}
