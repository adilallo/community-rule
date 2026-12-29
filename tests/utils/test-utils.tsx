import React, { type ReactElement } from "react";
import { cleanup, render, type RenderOptions } from "@testing-library/react";
import { AuthModalProvider } from "../../app/contexts/AuthModalContext";
import { EnabledPagesProvider } from "../../app/contexts/EnabledPagesContext";
import { MessagesProvider } from "../../app/contexts/MessagesContext";
import { CreateFlowProvider } from "../../app/(app)/create/context/CreateFlowContext";
import { resetAnonymousDraftWriteTracking } from "../../app/(app)/create/utils/anonymousDraftStorage";
import { clearCreateFlowPersistedDrafts } from "../../app/(app)/create/utils/clearCreateFlowPersistedDrafts";
import { clearCardWords } from "../../app/(app)/create/utils/openCardStorage";
import { enabledPages } from "../../lib/pageSwitches";
import messages from "../../messages/en/index";

/**
 * Custom render function: MessagesProvider, EnabledPagesProvider, AuthModalProvider (`Top` login), CreateFlowProvider.
 */
export function renderWithProviders(
  ui: ReactElement,
  options?: Omit<RenderOptions, "wrapper">,
) {
  return renderInProviders(ui, false, options);
}

/**
 * The same, with a create flow draft kept in the browser as on the site. The
 * decks show no card until that draft is read.
 */
export function renderWithStoredDraft(
  ui: ReactElement,
  options?: Omit<RenderOptions, "wrapper">,
) {
  return renderInProviders(ui, true, options);
}

/** For `afterEach`: the next test must not find this one's draft. */
export function forgetStoredDraft() {
  cleanup();
  clearCreateFlowPersistedDrafts();
  clearCardWords();
  resetAnonymousDraftWriteTracking();
}

function renderInProviders(
  ui: ReactElement,
  enableLocalDraftMirroring: boolean,
  options?: Omit<RenderOptions, "wrapper">,
) {
  function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <MessagesProvider messages={messages}>
        <EnabledPagesProvider pages={enabledPages()}>
          <AuthModalProvider>
            <CreateFlowProvider
              enableLocalDraftMirroring={enableLocalDraftMirroring}
            >
              {children}
            </CreateFlowProvider>
          </AuthModalProvider>
        </EnabledPagesProvider>
      </MessagesProvider>
    );
  }

  return render(ui, { wrapper: Wrapper, ...options });
}

/** True when a `beforeunload` listener called `preventDefault` (tab-close guard). */
export function dispatchBeforeUnload(): boolean {
  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
}

// Re-export everything from @testing-library/react for convenience
export * from "@testing-library/react";
