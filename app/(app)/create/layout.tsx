import type { Metadata } from "next";
import type { ReactNode } from "react";
import CreateFlowLayoutGate from "./CreateFlowLayoutGate";
import messages from "../../../messages/en/index";
import { routeMetadata } from "../../../lib/siteMetadata";

export const metadata: Metadata = routeMetadata("/create", {
  title: messages.metadata.create.title,
  description: messages.metadata.create.description,
});

export default function CreateFlowLayout({ children }: { children: ReactNode }) {
  return <CreateFlowLayoutGate>{children}</CreateFlowLayoutGate>;
}
