import type { ReactNode } from "react";
import { AppMain } from "../_components/AppMain";

export default function EmailChangeLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <AppMain>{children}</AppMain>;
}
