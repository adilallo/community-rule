import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createEvent,
  fireEvent,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import Top from "../../app/components/navigation/Top";
import { renderWithProviders } from "../utils/test-utils";
import { CREATE_FLOW_ANONYMOUS_KEY } from "../../app/(app)/create/utils/anonymousDraftStorage";
import { CORE_VALUE_DETAILS_STORAGE_KEY } from "../../app/(app)/create/utils/coreValueDetailsLocalStorage";
import { componentTestSuite } from "../utils/componentTestSuite";

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

type TopProps = React.ComponentProps<typeof Top>;

// Test folderTop=false variant (standard header)
componentTestSuite<TopProps>({
  component: Top,
  name: "Top (folderTop=false)",
  props: { folderTop: false } as TopProps,
  requiredProps: [],
  primaryRole: "banner",
  testCases: {
    renders: true,
    accessibility: true,
    keyboardNavigation: false,
    disabledState: false,
    errorState: false,
  },
});

// Test folderTop=true variant (home header)
// Note: Accessibility test may fail due to Next.js Script component behavior in test environment
componentTestSuite<TopProps>({
  component: Top,
  name: "Top (folderTop=true)",
  props: { folderTop: true } as TopProps,
  requiredProps: [],
  primaryRole: "banner",
  testCases: {
    renders: true,
    accessibility: false, // Disabled due to Next.js Script component in test environment
    keyboardNavigation: false,
    disabledState: false,
    errorState: false,
  },
});

describe('Top "Create rule" link', () => {
  beforeEach(() => {
    pushMock.mockReset();
    window.localStorage.clear();
  });
  afterEach(() => {
    window.localStorage.clear();
  });

  it("asks before it deletes the browser draft, and Keep my draft keeps all of it", async () => {
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({
        title: "Stale community",
        currentStep: "community-name",
      }),
    );
    window.localStorage.setItem(
      CORE_VALUE_DETAILS_STORAGE_KEY,
      JSON.stringify({ "1": { meaning: "m", signals: "s" } }),
    );

    renderWithProviders(<Top folderTop={false} />);

    const btn = screen.getByRole("link", {
      name: /^create rule/i,
    });
    await userEvent.click(btn);

    await screen.findByRole("dialog", {
      name: "Delete your draft and start a new Rule?",
    });
    await userEvent.click(
      screen.getByRole("button", { name: "Keep my draft" }),
    );

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(pushMock).not.toHaveBeenCalled();
    expect(window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toContain(
      "Stale community",
    );
    expect(
      window.localStorage.getItem(CORE_VALUE_DETAILS_STORAGE_KEY),
    ).not.toBeNull();
  });

  it("pads the standard header to hug Create rule", () => {
    renderWithProviders(<Top folderTop={false} />);
    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    expect(nav.className).toContain("py-[var(--space-200)]");
    expect(nav.className).toContain("lg:py-[var(--space-400)]");
    expect(nav.className).not.toContain("min-h-[var(--space-1000)]");
  });

  it("uses a filled Create rule button on the standard header", () => {
    renderWithProviders(<Top folderTop={false} />);
    const button = screen.getByRole("link", {
      name: /^create rule/i,
    });
    expect(button.className).toContain(
      "bg-[var(--color-surface-invert-primary)]",
    );
    expect(button.className).toContain(
      "text-[var(--color-content-invert-primary)]",
    );
  });

  it("uses a ghost Create rule button on the folder header", () => {
    renderWithProviders(<Top folderTop />);
    const button = screen.getByRole("link", {
      name: /^create rule/i,
    });
    expect(button.className).toContain("bg-transparent");
    expect(button.className).toContain(
      "text-[var(--color-content-default-brand-primary)]",
    );
  });
});

describe("Top header chrome", () => {
  it("renders each nav control once, including display:none copies", () => {
    for (const folderTop of [false, true]) {
      const { unmount } = renderWithProviders(
        <Top folderTop={folderTop} loggedIn />,
      );
      expect(
        screen.getAllByRole("link", {
          name: /navigate to workshops page/i,
          hidden: true,
        }),
      ).toHaveLength(1);
      expect(
        screen.getAllByRole("link", {
          name: /navigate to learn page/i,
          hidden: true,
        }),
      ).toHaveLength(1);
      expect(
        screen.getAllByRole("link", {
          name: /go to your profile/i,
          hidden: true,
        }),
      ).toHaveLength(1);
      expect(
        screen.getAllByRole("link", {
          name: /^create rule/i,
          hidden: true,
        }),
      ).toHaveLength(1);
      unmount();
    }
  });

  it("puts Templates between Learn and About, from 640 up", () => {
    for (const folderTop of [false, true]) {
      const { unmount } = renderWithProviders(<Top folderTop={folderTop} />);
      const links = screen.getAllByRole("link", { name: /^navigate to/i });
      expect(links.map((link) => link.getAttribute("href"))).toEqual([
        "/workshops",
        "/learn",
        "/templates",
        "/about",
      ]);
      expect(
        links.map((link) => link.classList.contains("max-md:hidden")),
      ).toEqual([false, false, true, false]);
      unmount();
    }
  });

  it("points Workshops at /workshops", () => {
    renderWithProviders(<Top folderTop={false} />);
    expect(
      screen.getByRole("link", { name: /navigate to workshops page/i }),
    ).toHaveAttribute("href", "/workshops");
  });

  it("labels the signed-out control Log in, not Sign in", () => {
    renderWithProviders(<Top folderTop={false} />);
    const logInControls = screen.getAllByRole("link", {
      name: /log in to your account/i,
    });
    expect(logInControls.length).toBeGreaterThan(0);
    logInControls.forEach((control) => {
      expect(control).toHaveTextContent("Log in");
    });
    expect(screen.queryByText("Sign in")).not.toBeInTheDocument();
  });

  it("shows Profile instead of Log in when signed in", () => {
    renderWithProviders(<Top folderTop={false} loggedIn />);
    expect(
      screen.getAllByRole("link", { name: /go to your profile/i }).length,
    ).toBeGreaterThan(0);
    expect(
      screen.queryByRole("link", { name: /log in to your account/i }),
    ).not.toBeInTheDocument();
  });

  it("opens the log in dialog on a plain click and leaves modified clicks to the browser", async () => {
    renderWithProviders(<Top folderTop={false} />);
    const logIn = screen.getByRole("link", { name: /log in to your account/i });
    expect(logIn).toHaveAttribute("href", "/login");

    const modified = createEvent.click(logIn, { metaKey: true });
    fireEvent(logIn, modified);
    expect(modified.defaultPrevented).toBe(false);

    const plain = createEvent.click(logIn);
    fireEvent(logIn, plain);
    expect(plain.defaultPrevented).toBe(true);
  });

  it("asks for a login link that opens Profile, whatever page it is on", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(JSON.stringify({ ok: true })));
    try {
      renderWithProviders(<Top folderTop={false} />);
      await user.click(
        screen.getByRole("link", { name: /log in to your account/i }),
      );
      await user.type(
        await screen.findByRole("textbox", { name: /email address/i }),
        "pat@example.com",
      );
      await user.click(
        screen.getByRole("button", { name: /send login link/i }),
      );
      await waitFor(() => {
        const sent = fetchMock.mock.calls.find(([url]) =>
          String(url).endsWith("/api/auth/magic-link/request"),
        );
        expect(JSON.parse(String(sent?.[1]?.body))).toMatchObject({
          email: "pat@example.com",
          next: "/profile",
        });
      });
    } finally {
      fetchMock.mockRestore();
    }
  });

  it("is a list of links with no menu roles", () => {
    for (const folderTop of [false, true]) {
      const { unmount } = renderWithProviders(<Top folderTop={folderTop} />);
      expect(screen.queryByRole("menubar")).not.toBeInTheDocument();
      expect(screen.queryByRole("menuitem")).not.toBeInTheDocument();
      expect(screen.getAllByRole("navigation")).toHaveLength(1);
      unmount();
    }
  });

  it("marks no link as current on Home", () => {
    renderWithProviders(<Top folderTop={false} />);
    screen.getAllByRole("link").forEach((link) => {
      expect(link).not.toHaveAttribute("aria-current");
    });
  });

  it("hides Log in or Profile when asked", () => {
    const { rerender } = renderWithProviders(
      <Top folderTop={false} hasLogIn={false} />,
    );
    expect(
      screen.queryByRole("link", { name: /log in to your account/i }),
    ).not.toBeInTheDocument();
    rerender(<Top folderTop={false} loggedIn hasProfile={false} />);
    expect(
      screen.queryByRole("link", { name: /go to your profile/i }),
    ).not.toBeInTheDocument();
  });

  it("keeps the standard logo and nav in separate columns", () => {
    renderWithProviders(<Top folderTop={false} loggedIn />);
    const logo = document.querySelector("[data-top='logo']");
    const nav = document.querySelector("[data-top='nav']");
    const headerNav = document.querySelector("header nav");
    expect(logo?.className).not.toMatch(/\bz-20\b/);
    expect(nav?.className).not.toMatch(/\babsolute\b/);
    expect(headerNav?.className).toContain("flex");
    expect(headerNav?.className).toContain(
      "lg:grid-cols-[minmax(max-content,1fr)_auto_minmax(max-content,1fr)]",
    );
  });

  it("puts the home links at the tab's end below md, between the wordmark and the tab's edge from md, and centers them on the page from 700", () => {
    renderWithProviders(<Top folderTop />);
    const nav = document.querySelector("[data-top='nav']");
    expect(nav?.className).toContain("max-md:justify-self-end");
    expect(nav?.className).toContain("md:max-[700px]:justify-self-center");
    expect(nav?.className).toContain("min-[700px]:absolute");
    expect(nav?.className).toContain("min-[700px]:left-1/2");
    expect(nav?.className).toContain("min-[700px]:-translate-x-1/2");
  });

  it("keeps a single home nav cluster and hides the folder wordmark below md", () => {
    renderWithProviders(<Top folderTop />);
    expect(
      screen.getAllByRole("link", {
        name: /navigate to workshops page/i,
        hidden: true,
      }),
    ).toHaveLength(1);
    const wordmark = screen.getByText("CommunityRule");
    expect(wordmark.className).toMatch(/\bhidden\b/);
    expect(wordmark.className).toContain("md:block");
  });

  it("steps the folder Create rule through the drawn button sizes", () => {
    renderWithProviders(<Top folderTop />);
    const link = screen.getByRole("link", { name: /^create rule/i });
    expect(link).toHaveClass(
      "button-xs",
      "md:button-s",
      "lg:button-l",
      "xl:button-xl",
    );
  });
});
