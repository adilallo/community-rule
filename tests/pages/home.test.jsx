import { beforeEach, describe, test, expect, vi } from "vitest";
import {
  act,
  renderWithProviders,
  screen,
  waitFor,
} from "../utils/test-utils";
import Page from "../../app/(marketing)/page";
import home from "../../messages/en/pages/home.json";

const loadRule = vi.hoisted(() => vi.fn());
vi.mock("../../lib/server/ruleInThisBrowser", () => ({
  loadRuleInThisBrowser: loadRule,
}));

beforeEach(() => {
  loadRule.mockReset().mockResolvedValue(null);
});

/** The page holds an async server part, which React only finishes in an awaited act. */
function renderPage() {
  return act(async () => {
    renderWithProviders(await Page());
  });
}

describe("Page", () => {
  test("shows a Rule finished without logging in above the headline", async () => {
    loadRule.mockResolvedValue({ id: "rule-1", title: "Oak Street Garden" });
    await renderPage();

    const open = screen.getByRole("link", {
      name: home.ruleInThisBrowser.openButton,
    });
    expect(open).toHaveAttribute("href", "/create/completed?ruleId=rule-1");
    expect(screen.getByText("Oak Street Garden")).toBeInTheDocument();
    expect(
      screen.getByText(home.ruleInThisBrowser.description),
    ).toBeInTheDocument();
    expect(
      open.compareDocumentPosition(screen.getByRole("heading", { level: 1 })) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  test("has no such message when there is no Rule to show", async () => {
    await renderPage();
    expect(
      screen.queryByText(home.ruleInThisBrowser.openButton),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(home.ruleInThisBrowser.description),
    ).not.toBeInTheDocument();
  });

  test("renders all main sections", async () => {
    await renderPage();

    // Check that all main sections are rendered (using getAllByText since there are multiple instances)
    expect(screen.getAllByText("Build the structure").length).toBeGreaterThan(0);
    expect(screen.getAllByText("before you need it").length).toBeGreaterThan(0);
    expect(
      screen.getAllByText(
        "Settle four things early. Agree how you talk, who belongs, how you decide and what happens when you disagree. Write your answers down together.",
      ).length,
    ).toBeGreaterThan(0);

    // Wait for dynamically imported components to load
    // Check CardSteps section (using getAllByText since there are multiple instances)
    await waitFor(() => {
      expect(
        screen.getAllByText("Your Rule in three steps").length,
      ).toBeGreaterThan(0);
    });
    expect(
      screen.getAllByText(
        "Your community can take these three steps together or one person at a time.",
      ).length,
    ).toBeGreaterThan(0);

    // FeatureGrid is next/dynamic — wait like other code-split sections
    await waitFor(() => {
      expect(
        screen.getAllByText("Tools for the parts that get hard")
          .length,
      ).toBeGreaterThan(0);
    });
    expect(
      screen.getAllByText(
        "Every community runs into the same problems. Your community can agree on how to handle them and keep a written record of what it decided.",
      ).length,
    ).toBeGreaterThan(0);

    // Check ask organizer section (using getAllByText since there are multiple instances)
    expect(screen.getAllByText("Still have questions?").length).toBeGreaterThan(
      0,
    );
    expect(
      screen.getAllByText("Get answers from an experienced organizer").length,
    ).toBeGreaterThan(0);
  });

  test("renders hero banner with correct data", async () => {
    await renderPage();

    // Check hero banner content (using getAllByText since there are multiple instances)
    expect(screen.getAllByText("Build the structure").length).toBeGreaterThan(0);
    expect(screen.getAllByText("before you need it").length).toBeGreaterThan(0);
    expect(
      screen.getAllByText(
        "Settle four things early. Agree how you talk, who belongs, how you decide and what happens when you disagree. Write your answers down together.",
      ).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText("Talk to a facilitator").length,
    ).toBeGreaterThan(0);
    const learnLinks = screen.getAllByRole("link", {
      name: "Talk to a facilitator",
    });
    expect(learnLinks[0]).toHaveAttribute("href", "/workshops");
    expect(
      screen.getAllByRole("link", { name: "Create rule" }).length,
    ).toBeGreaterThan(0);
    const heroHeading = screen.getByRole("heading", {
      level: 1,
      name: /Build the structure\s+before you need it/,
    });
    expect(heroHeading).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /^before you need it$/ }),
    ).not.toBeInTheDocument();
  });

  test("renders CardSteps section with correct data", async () => {
    await renderPage();

    // Wait for dynamically imported CardSteps component to load
    await waitFor(() => {
      expect(
        screen.getAllByText("Your Rule in three steps").length,
      ).toBeGreaterThan(0);
    });
    expect(
      screen.getAllByText(
        "Your community can take these three steps together or one person at a time.",
      ).length,
    ).toBeGreaterThan(0);

    // Check individual card content (using getAllByText since there are multiple instances)
    expect(
      screen.getAllByText("See what has worked for other communities").length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText(
        "Decide how you will decide while things are calm",
      ).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText(
        "Invite your members to read it and agree on changes as you grow",
      ).length,
    ).toBeGreaterThan(0);
  });

  test("renders feature grid with correct data", async () => {
    await renderPage();

    // Wait for dynamically imported FeatureGrid component to load
    await waitFor(() => {
      expect(
        screen.getAllByText("Tools for the parts that get hard")
          .length,
      ).toBeGreaterThan(0);
    });
    expect(
      screen.getAllByText(
        "Every community runs into the same problems. Your community can agree on how to handle them and keep a written record of what it decided.",
      ).length,
    ).toBeGreaterThan(0);
    const learnMore = screen.getAllByRole("link", {
      name: "Explore the patterns",
    });
    expect(learnMore[0]).toHaveAttribute("href", "/templates");
    expect(
      screen.getByRole("link", { name: /Choose how you decide/ }),
    ).toHaveAttribute("href", "/create/decision-approaches");
    expect(
      screen.getByRole("link", { name: /Name your values/ }),
    ).toHaveAttribute("href", "/how-it-works");
    expect(
      screen.getByRole("link", { name: /Define membership/ }),
    ).toHaveAttribute("href", "/create/membership-methods");
    expect(
      screen.getByRole("link", { name: /Plan for conflict/ }),
    ).toHaveAttribute("href", "/create/conflict-management");
  });

  test("keeps a single page heading and leaves Card Steps unlinked", async () => {
    await renderPage();

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /Build the structure\s+before you need it/,
      }),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(
        screen.getByRole("heading", {
          name: "Tools for the parts that get hard",
        }),
      ).toBeInTheDocument();
    });

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Tools for the parts that get hard",
      }).tagName,
    ).toBe("H2");
    expect(
      screen.getByRole("heading", { name: "Still have questions?" }).tagName,
    ).toBe("H2");
    expect(
      screen.queryByRole("link", {
        name: /See what has worked for other communities/,
      }),
    ).not.toBeInTheDocument();
  });

  test("renders ask organizer section with correct data", async () => {
    await renderPage();

    // Check ask organizer content (using getAllByText since there are multiple instances)
    expect(screen.getAllByText("Still have questions?").length).toBeGreaterThan(
      0,
    );
    expect(
      screen.getAllByText("Get answers from an experienced organizer").length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByText("Ask an organizer").length).toBeGreaterThan(0);
  });

  test("renders all component sections", async () => {
    await renderPage();

    // Check that all major components are present by looking for their content
    // HeroBanner
    expect(screen.getAllByText("Build the structure").length).toBeGreaterThan(0);

    // Wait for dynamically imported components to load
    // LogoWall - should be present (even if just the component structure)
    // CardSteps
    await waitFor(() => {
      expect(
        screen.getAllByText("Your Rule in three steps").length,
      ).toBeGreaterThan(0);
    });

    // RuleStack - should be present
    // FeatureGrid
    await waitFor(() => {
      expect(
        screen.getAllByText("Tools for the parts that get hard")
          .length,
      ).toBeGreaterThan(0);
    });

    // QuoteBlock - should be present
    // AskOrganizer
    expect(screen.getAllByText("Still have questions?").length).toBeGreaterThan(
      0,
    );
  });

  test("has correct page structure", async () => {
    await renderPage();

    const mainContainer = screen.getAllByText("Build the structure")[0].closest("div");
    expect(mainContainer).toBeInTheDocument();
  });

  test("renders call-to-action elements", async () => {
    await renderPage();

    // Check CTA button in hero banner
    expect(
      screen.getAllByText("Talk to a facilitator").length,
    ).toBeGreaterThan(0);

    // Check CTA button in ask organizer section
    expect(screen.getAllByText("Ask an organizer").length).toBeGreaterThan(0);
  });

  test("renders descriptive text content", async () => {
    await renderPage();

    // Check main description (using getAllByText since there are multiple instances)
    expect(
      screen.getAllByText(
        "Settle four things early. Agree how you talk, who belongs, how you decide and what happens when you disagree. Write your answers down together.",
      ).length,
    ).toBeGreaterThan(0);

    // Wait for dynamically imported CardSteps component
    await waitFor(() => {
      expect(
        screen.getAllByText(
          "Your community can take these three steps together or one person at a time.",
        ).length,
      ).toBeGreaterThan(0);
    });

    // Wait for dynamically imported FeatureGrid component
    await waitFor(() => {
      expect(
        screen.getAllByText(
          "Every community runs into the same problems. Your community can agree on how to handle them and keep a written record of what it decided.",
        ).length,
      ).toBeGreaterThan(0);
    });

    // Check ask organizer description (using getAllByText since there are multiple instances)
    expect(
      screen.getAllByText("Get answers from an experienced organizer").length,
    ).toBeGreaterThan(0);
  });

  test("renders section titles correctly", async () => {
    await renderPage();

    // Check all section titles (using getAllByText since there are multiple instances)
    expect(screen.getAllByText("Build the structure").length).toBeGreaterThan(0);

    // Wait for dynamically imported components
    await waitFor(() => {
      expect(
        screen.getAllByText("Your Rule in three steps").length,
      ).toBeGreaterThan(0);
    });
    await waitFor(() => {
      expect(
        screen.getAllByText("Tools for the parts that get hard")
          .length,
      ).toBeGreaterThan(0);
    });
    expect(screen.getAllByText("Still have questions?").length).toBeGreaterThan(
      0,
    );
  });

  test("renders CardSteps step tiles with correct content", async () => {
    await renderPage();

    // Wait for dynamically imported CardSteps component
    await waitFor(() => {
      // Three Step tiles inside CardSteps
      expect(
        screen.getAllByText("See what has worked for other communities")
          .length,
      ).toBeGreaterThan(0);
    });
    expect(
      screen.getAllByText(
        "Decide how you will decide while things are calm",
      ).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText(
        "Invite your members to read it and agree on changes as you grow",
      ).length,
    ).toBeGreaterThan(0);
  });

  test("renders subtitle content correctly", async () => {
    await renderPage();

    // Check subtitles (using getAllByText since there are multiple instances)
    expect(screen.getAllByText("before you need it").length).toBeGreaterThan(0);

    // Wait for dynamically imported components
    await waitFor(() => {
      expect(
        screen.getAllByText(
          "Your community can take these three steps together or one person at a time.",
        ).length,
      ).toBeGreaterThan(0);
    });
    await waitFor(() => {
      expect(
        screen.getAllByText(
          "Every community runs into the same problems. Your community can agree on how to handle them and keep a written record of what it decided.",
        ).length,
      ).toBeGreaterThan(0);
    });
    expect(
      screen.getAllByText("Get answers from an experienced organizer").length,
    ).toBeGreaterThan(0);
  });
});
