import React, { Suspense, useEffect } from "react";
import Login from "../../app/components/modals/Login";
import LoginForm from "../../app/components/modals/Login/LoginForm";
import messages from "../../messages/en/index";

const backToHome = messages.pages.login.backToHome;

/**
 * Storybook runs outside Next.js request context; successful "Send link" needs fetch mocked
 * because `requestMagicLink` POSTs to `/api/auth/magic-link/request`.
 */
function MagicLinkFetchMock({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const orig = globalThis.fetch;
    globalThis.fetch = async (
      input: RequestInfo | URL,
      init?: RequestInit,
    ): Promise<Response> => {
      const url =
        typeof input === "string"
          ? input
          : input instanceof URL
            ? input.href
            : input.url;
      if (url.includes("/api/auth/magic-link/request")) {
        return new Response("{}", {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return orig(input as Request, init);
    };
    return () => {
      globalThis.fetch = orig;
    };
  }, []);
  return <>{children}</>;
}

/** Fake marketing page behind the overlay (header “Log in” opens `AuthModalProvider` with this look). */
function FakeMarketingPageBehindOverlay({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-h-[100dvh] overflow-hidden">
      <div
        className="absolute inset-0 bg-[var(--color-surface-invert-brand-primary)]"
        aria-hidden
      />
      <div className="relative z-0 px-8 py-16">
        <p className="max-w-md text-large-paragraph text-[var(--color-content-invert-primary)]">
          Placeholder page content — the login overlay portals above this and
          uses backdrop blur (`blurredYellow`).
        </p>
      </div>
      {children}
    </div>
  );
}

export default {
  title: "Components/Modals/Login",
  component: Login,
  parameters: {
    layout: "fullscreen",
    nextjs: {
      appDirectory: true,
      navigation: {
        pathname: "/",
      },
    },
    docs: {
      description: {
        component:
          '**Primary UX:** `AuthModalProvider` opens this as a **popup overlay** on top of the current page — `backdropVariant="blurredYellow"`, `usePortal` (default). **`/login`** is a thin full-page shell: yellow **solid** backdrop, `usePortal={false}`, same `LoginForm` inside.',
      },
    },
  },
  decorators: [
    (Story: () => React.ReactNode) => (
      <MagicLinkFetchMock>
        <Story />
      </MagicLinkFetchMock>
    ),
  ],
  tags: ["autodocs"],
};

/** Matches `AuthModalProvider`: blurred backdrop + portal over whatever route the user was on. */
export const HeaderOverlayBlurred = {
  name: "Header overlay (blurred — default)",
  parameters: {
    docs: {
      description: {
        story:
          'Same as **Log in** from the site header: `backdropVariant="blurredYellow"`, `usePortal`, no “Back to home” under the card.',
      },
    },
  },
  render: () => (
    <FakeMarketingPageBehindOverlay>
      <Login
        isOpen
        onClose={() => {}}
        backdropVariant="blurredYellow"
        usePortal
        ariaLabelledBy="login-modal-heading"
      >
        <Suspense fallback={<p className="p-6 text-small-paragraph">Loading…</p>}>
          <LoginForm onClose={() => {}} />
        </Suspense>
      </Login>
    </FakeMarketingPageBehindOverlay>
  ),
};

/** Matches `app/(app)/login/page.tsx`: dedicated route, solid yellow, no portal. */
export const FullPageRouteSolid = {
  name: "Full-page route (/login — solid)",
  parameters: {
    nextjs: {
      navigation: { pathname: "/login" },
    },
    docs: {
      description: {
        story:
          "Verify-email **error** links and bookmarks use `/login` with a **solid** backdrop and `usePortal={false}`.",
      },
    },
  },
  decorators: [
    (Story: () => React.ReactNode) => (
      <div className="min-h-[100dvh] bg-[var(--color-surface-invert-brand-primary)]">
        <Story />
      </div>
    ),
  ],
  render: () => (
    <Login
      isOpen
      onClose={() => {}}
      backdropVariant="solid"
      usePortal={false}
      ariaLabelledBy="login-modal-heading"
      belowCard={
        <a
          href="/"
          className="text-center text-small-paragraph text-[var(--color-content-invert-tertiary)] hover:opacity-90"
        >
          {backToHome}
        </a>
      }
    >
      <Suspense fallback={<p className="p-6 text-small-paragraph">Loading…</p>}>
        <LoginForm onClose={() => {}} />
      </Suspense>
    </Login>
  ),
};

export const LinkExpired = {
  name: "Link expired",
  parameters: {
    nextjs: {
      navigation: {
        pathname: "/login",
        query: { error: "expired_link" },
      },
    },
    docs: {
      description: {
        story:
          "Expired or used login links land on this heading, with Send a new link.",
      },
    },
  },
  decorators: [
    (Story: () => React.ReactNode) => (
      <div className="min-h-[100dvh] bg-[var(--color-surface-invert-brand-primary)]">
        <Story />
      </div>
    ),
  ],
  render: () => (
    <Login
      isOpen
      onClose={() => {}}
      backdropVariant="solid"
      usePortal={false}
      ariaLabelledBy="login-modal-heading"
      belowCard={
        <a
          href="/"
          className="text-center text-small-paragraph text-[var(--color-content-invert-tertiary)] hover:opacity-90"
        >
          {backToHome}
        </a>
      }
    >
      <Suspense fallback={<p className="p-6 text-small-paragraph">Loading…</p>}>
        <LoginForm onClose={() => {}} />
      </Suspense>
    </Login>
  ),
};

export const ModalChromeOnly = {
  name: "Modal chrome only (placeholder)",
  render: () => (
    <div className="min-h-[100dvh] bg-[var(--color-surface-invert-brand-primary)]">
      <Login
        isOpen
        onClose={() => {}}
        backdropVariant="solid"
        usePortal={false}
        ariaLabelledBy="login-modal-heading"
        belowCard={
          <a
            href="/"
            className="text-center text-small-paragraph text-[var(--color-content-invert-tertiary)] hover:opacity-90"
          >
            {backToHome}
          </a>
        }
      >
        <p
          id="login-modal-heading"
          className="px-2 py-4 text-[var(--color-content-default-primary)]"
        >
          Placeholder body — use &quot;Header overlay&quot; or &quot;Full-page
          route&quot; for the real flow.
        </p>
      </Login>
    </div>
  ),
};

export const FormOnly = {
  name: "Login form (card inset)",
  parameters: {
    docs: {
      description: {
        story:
          "Form only, for inspecting copy and layout without overlay chrome. In the app it is always wrapped by `Login` (modal) or the `/login` page shell.",
      },
    },
  },
  decorators: [
    (Story: () => React.ReactNode) => (
      <div className="min-h-[200px] bg-[var(--color-surface-invert-brand-primary)] p-8">
        <Story />
      </div>
    ),
  ],
  render: () => (
    <div className="mx-auto max-w-[560px] rounded-[20px] bg-[var(--color-surface-default-primary)] p-6 shadow-lg">
      <Suspense fallback={<p className="text-small-paragraph">Loading…</p>}>
        <LoginForm />
      </Suspense>
    </div>
  ),
};
