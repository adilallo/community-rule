import {
  act,
  renderWithProviders as render,
  screen,
  cleanup,
  waitFor,
} from "../utils/test-utils";
import userEvent from "@testing-library/user-event";
import { vi, describe, test, expect, afterEach } from "vitest";
import React from "react";
import Page from "../../app/(marketing)/page";
import Footer from "../../app/components/navigation/Footer";

vi.mock("../../lib/server/ruleInThisBrowser", () => ({
  loadRuleInThisBrowser: async () => null,
}));

vi.mock("next/dynamic", async () => {
  const { default: syncDynamic } = await import("../utils/mockNextDynamicSync.js");
  return { default: syncDynamic };
});

/** The page holds an async server part, which React only finishes in an awaited act. */
function renderPageWithFooter() {
  return act(async () => {
    render(
      <>
        {await Page()}
        <Footer />
      </>,
    );
  });
}

function renderPage() {
  return act(async () => {
    render(await Page());
  });
}

afterEach(() => {
  cleanup();
});

describe("User Journey Integration", () => {
  test("new user discovers the application through hero section", async () => {
    const user = userEvent.setup();
    await renderPageWithFooter();

    expect(
      screen.getByText(/Settle four things early/),
    ).toBeInTheDocument();

    const learnLinks = screen.getAllByRole("link", {
      name: "Talk to a facilitator",
    });
    await user.click(learnLinks[0]);

    await waitFor(() => {
      expect(screen.getAllByText("Your Rule in three steps").length).toBeGreaterThan(0);
    });
  });

  test("user explores different governance types", async () => {
    const user = userEvent.setup();
    await renderPage();

    await waitFor(() => {
      expect(screen.getByText("Devolution")).toBeInTheDocument();
    });
    expect(screen.getAllByText("Consensus").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Do-ocracy").length).toBeGreaterThan(0);
    expect(screen.getByText("Solidarity Network")).toBeInTheDocument();

    const seeHowLinks = screen.getAllByRole("link", {
      name: "See how it works",
    });
    expect(seeHowLinks.length).toBeGreaterThan(0);

    await user.click(seeHowLinks[0]);
    expect(seeHowLinks[0]).toBeInTheDocument();
  });

  test("user navigates through the application using header navigation", async () => {
    await renderPageWithFooter();

    const navigationLinks = screen.getAllByRole("link");
    const headerNavLinks = navigationLinks.filter(
      (link) =>
        link.textContent?.includes("Use Cases") ||
        link.textContent?.includes("Learn") ||
        link.textContent?.includes("About"),
    );

    for (const link of headerNavLinks) {
      expect(link).toBeInTheDocument();
      expect(link).toHaveAttribute("href");
    }
  });

  test("user seeks help through ask organizer section", async () => {
    const user = userEvent.setup();
    await renderPage();

    expect(screen.getByText("Still have questions?")).toBeInTheDocument();
    expect(
      screen.getByText("Get answers from an experienced organizer"),
    ).toBeInTheDocument();

    const askCta = screen.getByTestId("ask-organizer-cta");
    await user.click(askCta);
    expect(
      await screen.findByRole("dialog", { name: /ask an organizer/i }),
    ).toBeInTheDocument();
  });

  test("user explores the process through CardSteps", async () => {
    await renderPage();

    await waitFor(() => {
      expect(
        screen.getByText("See what has worked for other communities"),
      ).toBeInTheDocument();
    });
    expect(
      screen.getByText("Decide how you will decide while things are calm"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Invite your members to read it and agree on changes as you grow",
      ),
    ).toBeInTheDocument();

    const stepNumbers = screen.getAllByText(/1|2|3/);
    expect(stepNumbers.length).toBeGreaterThan(0);
  });

  test("user accesses contact information through footer", async () => {
    await renderPageWithFooter();

    const emailLink = screen.getByRole("link", { name: "medlab@colorado.edu" });
    expect(emailLink).toHaveAttribute("href", "mailto:medlab@colorado.edu");

    const blueskyLink = screen.getByRole("link", {
      name: "Follow us on Bluesky",
    });
    const giteaLink = screen.getByRole("link", {
      name: "View source on Gitea",
    });
    const mastodonLink = screen.getByRole("link", {
      name: "Follow us on Mastodon",
    });

    expect(blueskyLink).toBeInTheDocument();
    expect(giteaLink).toBeInTheDocument();
    expect(mastodonLink).toBeInTheDocument();
  });

  test("user explores features and benefits", async () => {
    await renderPage();

    await waitFor(() => {
      expect(
        screen.getByText("Tools for the parts that get hard"),
      ).toBeInTheDocument();
    });
    expect(
      screen.getByText(
        "Every community runs into the same problems. Your community can agree on how to handle them and keep a written record of what it decided.",
      ),
    ).toBeInTheDocument();

    expect(
      screen.getByText(/The rules of decision-making must be open/),
    ).toBeInTheDocument();
  });

  test("user interacts with logo wall and social proof", async () => {
    await renderPageWithFooter();

    await waitFor(() => {
      const logoImages = screen.getAllByRole("img");
      const partnerLogos = logoImages.filter(
        (img) =>
          img.alt?.includes("Food Not Bombs") ||
          img.alt?.includes("Boulder County Street Medics") ||
          img.alt?.includes("Mutual Aid Colorado"),
      );
      expect(partnerLogos.length).toBeGreaterThan(0);
    });

    const blueskyLink = screen.getByRole("link", { name: /Bluesky/i });
    const giteaLink = screen.getByRole("link", { name: /Gitea/i });
    const mastodonLink = screen.getByRole("link", { name: /Mastodon/i });
    expect(blueskyLink).toBeInTheDocument();
    expect(giteaLink).toBeInTheDocument();
    expect(mastodonLink).toBeInTheDocument();
  });

  test("user completes the full journey from discovery to action", async () => {
    await renderPageWithFooter();

    expect(screen.getByText("Build the structure")).toBeInTheDocument();
    expect(screen.getByText("before you need it")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getAllByText("Your Rule in three steps").length).toBeGreaterThan(0);
    });

    await waitFor(() => {
      expect(screen.getAllByText(/Consensus/i).length).toBeGreaterThan(0);
    });

    await waitFor(() => {
      expect(
        screen.getByText("Tools for the parts that get hard"),
      ).toBeInTheDocument();
    });

    expect(
      screen.getByText(/The rules of decision-making must be open/),
    ).toBeInTheDocument();

    const seeHowLinks = screen.getAllByRole("link", {
      name: "See how it works",
    });
    expect(seeHowLinks.length).toBeGreaterThan(0);

    expect(screen.getByText("Still have questions?")).toBeInTheDocument();
  });

  test("user can access all navigation options consistently", async () => {
    await renderPageWithFooter();

    const footerLinks = screen.getAllByRole("link");
    const navigationLinks = footerLinks.filter(
      (link) =>
        link.textContent?.includes("Templates") ||
        link.textContent?.includes("Learn") ||
        link.textContent?.includes("About"),
    );
    expect(navigationLinks.length).toBeGreaterThan(0);

    navigationLinks.forEach((link) => {
      expect(link).not.toHaveAttribute("tabindex", "-1");
    });
  });

  test("user can complete actions without errors", async () => {
    const user = userEvent.setup();
    await renderPageWithFooter();

    const buttons = screen.getAllByRole("button");
    const links = screen.getAllByRole("link");

    for (const button of buttons) {
      await user.click(button);
      expect(button).toBeInTheDocument();
    }

    for (const link of links) {
      expect(link).toBeInTheDocument();
      expect(link).not.toHaveAttribute("tabindex", "-1");
    }
  });
});
