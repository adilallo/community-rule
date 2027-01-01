import type { ReactNode } from "react";
import { getNavAuthAccountId } from "../../../lib/server/navAuth";
import CreateFlowLayoutClient from "./CreateFlowLayoutClient";
import { CreateFlowMessagesProvider } from "./context/CreateFlowMessagesProvider";
import { MissingPageProvider } from "./context/MissingPageContext";

/**
 * Server-renders the create-flow chrome shell so users see real layout instead
 * of a black `aria-busy` div while the client bundle hydrates. The provider
 * inside `CreateFlowLayoutClient` defers `localStorage` reads to a mount-once
 * effect so SSR + first client render align.
 *
 * Who is logged in goes along, so the stored draft of that account shows
 * without waiting for the session check.
 */
export default async function CreateFlowLayoutGate({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <CreateFlowMessagesProvider>
      <MissingPageProvider>
        <CreateFlowLayoutClient serverAccount={await getNavAuthAccountId()}>
          {children}
        </CreateFlowLayoutClient>
      </MissingPageProvider>
    </CreateFlowMessagesProvider>
  );
}
