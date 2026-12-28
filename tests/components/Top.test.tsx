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

const { pushMock, pathname } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  pathname: { current: "/" },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => pathname.current,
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

  it("opens the first step without a question and leaves the browser draft alone", async () => {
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

    expect(pushMock).toHaveBeenCalledWith("/create/informational");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toContain(
      "Stale community",
    );
    expect(
      window.localStorage.getItem(CORE_VALUE_DETAILS_STORAGE_KEY),
    ).not.toBeNull();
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

  it("links to Workshops, Learn and About, and to no other page", () => {
    for (const folderTop of [false, true]) {
      const { unmount } = renderWithProviders(<Top folderTop={folderTop} />);
      const links = screen.getAllByRole("link", { name: /^navigate to/i });
      expect(links.map((link) => link.getAttribute("href"))).toEqual([
        "/workshops",
        "/learn",
        "/about",
      ]);
      expect(
        screen.queryByRole("link", { name: /templates/i }),
      ).not.toBeInTheDocument();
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

  it("puts Profile where Log in was, and keeps it as the current page on Profile", () => {
    const words = () =>
      screen.getAllByRole("link").map((link) => link.textContent);
    const profile = () =>
      screen.getByRole("link", { name: /go to your profile/i });
    const { unmount } = renderWithProviders(<Top folderTop={false} />);
    expect(words().slice(-3)).toEqual(["About", "Log in", "Create rule"]);
    unmount();
    const home = renderWithProviders(<Top folderTop={false} loggedIn />);
    expect(words().slice(-3)).toEqual(["About", "Profile", "Create rule"]);
    expect(profile()).not.toHaveAttribute("aria-current");
    home.unmount();
    pathname.current = "/profile";
    try {
      renderWithProviders(<Top folderTop={false} loggedIn />);
      expect(words().slice(-3)).toEqual(["About", "Profile", "Create rule"]);
      expect(profile()).toHaveAttribute("aria-current", "page");
    } finally {
      pathname.current = "/";
    }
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

  it("gives Home the same boxes as every other page, plus the yellow tab", () => {
    const draw = (folderTop: boolean, loggedIn = false) => {
      const { container, unmount } = renderWithProviders(
        <Top folderTop={folderTop} loggedIn={loggedIn} />,
      );
      const boxes = [...container.querySelectorAll("nav, [data-top]")].map(
        (element) => element.className,
      );
      const tab = container.querySelectorAll(
        "nav [class*='bg-[var(--color-surface-invert-brand-primary)]']",
      );
      unmount();
      return { boxes, tab: tab.length };
    };
    const home = draw(true);
    const other = draw(false);
    expect(home.boxes).toEqual(other.boxes);
    expect(draw(true, true)).toEqual(home);
    expect(home.tab).toBeGreaterThan(0);
    expect(other.tab).toBe(0);
  });

  it("steps Create rule through the drawn button sizes on every page", () => {
    for (const folderTop of [false, true]) {
      const { unmount } = renderWithProviders(<Top folderTop={folderTop} />);
      expect(screen.getByRole("link", { name: /^create rule/i })).toHaveClass(
        "button-xs",
        "lg:button-l",
        "xl:button-xl",
      );
      unmount();
    }
  });
});
