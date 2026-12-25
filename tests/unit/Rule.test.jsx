import {
  renderWithProviders as render,
  screen,
  fireEvent,
  within,
} from "../utils/test-utils";
import { describe, it, expect, vi } from "vitest";
import Rule from "../../app/components/cards/Rule";

describe("Rule Component", () => {
  const defaultProps = {
    title: "Test Rule",
    description: "This is a test rule description",
  };

  it("draws the line under the name only when something sits under it", () => {
    const nameLine = () =>
      screen.getByRole("article").querySelector(".border-b");
    const { rerender } = render(<Rule title="Juniper Street Tenants" />);
    expect(nameLine()).toBeNull();
    rerender(
      <Rule title="Juniper Street Tenants" description="We rent on one block." />,
    );
    expect(nameLine()).not.toBeNull();
  });

  it("renders rule card with all required information", () => {
    render(<Rule {...defaultProps} />);

    expect(screen.getByText("Test Rule")).toBeInTheDocument();
    expect(
      screen.getByText("This is a test rule description"),
    ).toBeInTheDocument();
  });

  it("renders with custom className", () => {
    const customClass = "custom-rule-card";
    render(<Rule {...defaultProps} className={customClass} />);

    const card = screen.getByRole("article");
    expect(card).toHaveClass(customClass);
  });

  it("applies default background color", () => {
    render(<Rule {...defaultProps} />);

    const card = screen.getByRole("article");
    expect(card).toHaveClass("bg-[var(--color-community-teal-100)]");
  });

  it("applies custom background color", () => {
    const customBg = "bg-blue-100";
    render(<Rule {...defaultProps} backgroundColor={customBg} />);

    const card = screen.getByRole("article");
    expect(card).toHaveClass(customBg);
  });

  it("renders with icon when provided", () => {
    const Icon = () => <span data-testid="icon">🚀</span>;
    render(<Rule {...defaultProps} icon={<Icon />} />);

    expect(screen.getByTestId("icon")).toBeInTheDocument();
  });

  it("handles click events", () => {
    const handleClick = vi.fn();
    render(<Rule {...defaultProps} onClick={handleClick} />);

    const card = screen.getByRole("button");
    fireEvent.click(card);

    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it("handles keyboard events", () => {
    const handleClick = vi.fn();
    render(<Rule {...defaultProps} onClick={handleClick} />);

    const card = screen.getByRole("button");

    // Test Enter key
    fireEvent.keyDown(card, { key: "Enter" });
    expect(handleClick).toHaveBeenCalledTimes(1);

    // Test Space key
    fireEvent.keyDown(card, { key: " " });
    expect(handleClick).toHaveBeenCalledTimes(2);
  });

  it("renders as a link when href is set", () => {
    const handleClick = vi.fn();
    render(
      <Rule
        {...defaultProps}
        href="/create/review-template/consensus"
        onClick={handleClick}
      />,
    );

    const card = screen.getByRole("link", {
      name: "Test Rule",
    });
    expect(card).toHaveAttribute("href", "/create/review-template/consensus");
    fireEvent.click(card, { preventDefault() {} });
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it("makes only the title a link when titleHref is set", () => {
    const onInvite = vi.fn();
    render(
      <Rule
        {...defaultProps}
        title="Garden coop"
        titleHref="/create/completed?ruleId=rule-1"
        hasBottomLinks
        bottomLinks={[{ id: "invite", label: "Invite your members", onClick: onInvite }]}
      />,
    );

    const card = screen.getByRole("article");
    const name = screen.getByRole("link", { name: "Garden coop" });
    expect(name).toHaveAttribute("href", "/create/completed?ruleId=rule-1");
    expect(name).toHaveTextContent(/^Garden coop$/);
    expect(
      screen.getByRole("heading", { level: 3, name: "Garden coop" }),
    ).toContainElement(name);
    expect(card.querySelectorAll("a, button")).toHaveLength(2);
    expect(card).not.toHaveAttribute("tabindex");
    expect(card).not.toHaveClass("cursor-pointer");
    fireEvent.click(screen.getByRole("button", { name: "Invite your members" }));
    expect(onInvite).toHaveBeenCalledTimes(1);
  });

  it("runs onTitleClick from the title of a card with bottom links", () => {
    const onOpen = vi.fn();
    render(
      <Rule
        {...defaultProps}
        title="Garden coop"
        onTitleClick={onOpen}
        hasBottomLinks
        bottomLinks={[{ id: "del", label: "Delete", onClick: vi.fn() }]}
      />,
    );

    fireEvent.click(screen.getByRole("article"));
    fireEvent.click(screen.getByText(defaultProps.description));
    expect(onOpen).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Garden coop" }));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["a link", { titleHref: "/rules/1", hasBottomLinks: true }, "link"],
    [
      "a button above bottom links",
      { onTitleClick: () => {}, hasBottomLinks: true },
      "button",
    ],
    ["a button", { onTitleClick: () => {} }, "button"],
  ])("keeps the title %s inside the heading titleAs asks for", (_, props, role) => {
    render(<Rule {...defaultProps} {...props} titleAs="h2" />);
    const heading = screen.getByRole("heading", { name: "Test Rule" });
    expect(heading.tagName).toBe("H2");
    expect(
      within(heading).getByRole(role, { name: "Test Rule" }),
    ).toBeInTheDocument();
  });

  it("names a bottom link with its own ariaLabel and keeps the visible words", () => {
    render(
      <Rule
        {...defaultProps}
        hasBottomLinks
        bottomLinks={[
          {
            id: "del",
            label: "Delete",
            ariaLabel: "Delete Garden coop",
            onClick: vi.fn(),
          },
        ]}
      />,
    );

    expect(
      screen.getByRole("button", { name: "Delete Garden coop" }),
    ).toHaveTextContent(/^Delete$/);
  });

  it("shows the hover edge only on a card that can be pressed", () => {
    const hoverEdge =
      "hover:outline-[var(--color-border-invert-brand-primary)]";
    const { unmount } = render(<Rule {...defaultProps} onClick={() => {}} />);
    const card = screen.getByRole("button");
    expect(card).toHaveClass(hoverEdge);
    expect(card.className).not.toMatch(/hover:shadow/);
    unmount();

    render(<Rule {...defaultProps} />);
    expect(screen.getByRole("article")).not.toHaveClass(hoverEdge);
  });

  it("renders with proper accessibility attributes", () => {
    render(<Rule {...defaultProps} onClick={() => {}} />);

    const card = screen.getByRole("button");
    expect(card).toHaveAttribute("aria-label", "Test Rule");
    expect(card).toHaveAttribute("tabIndex", "0");
  });

  it("is a static article without a Learn more governance-pattern name", () => {
    render(<Rule {...defaultProps} />);

    const card = screen.getByRole("article");
    expect(card).not.toHaveAttribute("aria-label");
    expect(
      screen.queryByRole("button", {
        name: /Learn more about Test Rule governance pattern/,
      }),
    ).not.toBeInTheDocument();
  });

  it("handles empty description gracefully", () => {
    render(<Rule {...defaultProps} description="" />);

    expect(screen.getByText("Test Rule")).toBeInTheDocument();
    expect(
      screen.queryByText("This is a test rule description"),
    ).not.toBeInTheDocument();
  });

  it("clicking editable title calls onTitleClick and does not fire card onClick", () => {
    const onCard = vi.fn();
    const onTitle = vi.fn();
    render(
      <Rule
        {...defaultProps}
        expanded={true}
        onClick={onCard}
        onTitleClick={onTitle}
      />,
    );
    fireEvent.click(screen.getByTestId("rule-title-edit"));
    expect(onTitle).toHaveBeenCalledTimes(1);
    expect(onCard).not.toHaveBeenCalled();
  });

  it("clicking editable description calls onDescriptionClick and does not fire card onClick", () => {
    const onCard = vi.fn();
    const onDesc = vi.fn();
    render(
      <Rule
        {...defaultProps}
        expanded={true}
        onClick={onCard}
        onDescriptionClick={onDesc}
        descriptionEmptyHint="Add description"
      />,
    );
    fireEvent.click(screen.getByTestId("rule-description-edit"));
    expect(onDesc).toHaveBeenCalledTimes(1);
    expect(onCard).not.toHaveBeenCalled();
  });

  it.each(["M", "L"])("fills its container at size %s", (size) => {
    render(<Rule {...defaultProps} expanded size={size} />);

    const card = screen.getByRole("article");
    expect(card).toHaveClass("w-full", `rule-${size.toLowerCase()}`);
    expect(card).toHaveAttribute("data-expanded", "true");
  });

  it("applies proper accessibility attributes", () => {
    render(<Rule {...defaultProps} expanded={true} onClick={() => {}} />);

    const card = screen.getByRole("button");
    expect(card).toHaveAttribute("aria-expanded", "true");
    expect(card).toHaveAttribute("tabIndex", "0");
  });

  it("renders without icon when not provided", () => {
    render(<Rule {...defaultProps} />);

    expect(screen.queryByTestId("icon")).not.toBeInTheDocument();
  });

  it("applies the shared shadow", () => {
    render(<Rule {...defaultProps} />);

    const card = screen.getByRole("article");
    expect(card).toHaveClass("shadow-[0px_0px_48px_0px_rgba(0,0,0,0.1)]");
  });

  it("keeps a static card title out of the heading outline", () => {
    render(<Rule {...defaultProps} />);

    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    const title = screen.getByText("Test Rule");
    expect(title.tagName).toBe("P");
  });

  it("wraps a long title instead of cutting it", () => {
    const longTitle = "Mutual Aid and Neighborhood Resilience Collective";
    render(<Rule {...defaultProps} title={longTitle} />);

    const title = screen.getByText(longTitle);
    expect(title).toHaveClass("font-bricolage-grotesque", "break-words");
    expect(title.className).not.toMatch(/truncate|line-clamp/);
  });

  it("puts the description under the categories, behind a top edge", () => {
    const categories = [
      {
        name: "Values",
        chipOptions: [
          { id: "v1", label: "Consciousness", state: "unselected" },
        ],
      },
    ];
    render(<Rule {...defaultProps} expanded={true} categories={categories} />);

    const description = screen.getByText("This is a test rule description");
    expect(
      screen.getByText("Values").compareDocumentPosition(description) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).not.toBe(0);
    expect(description.parentElement).toHaveClass("border-t");
  });

  it("applies a runtime surface color over the background class", () => {
    render(<Rule {...defaultProps} surfaceColor="rgb(12, 80, 40)" />);
    expect(screen.getByRole("article")).toHaveStyle({
      backgroundColor: "rgb(12, 80, 40)",
    });
  });

  it("renders with logo URL", () => {
    render(
      <Rule
        {...defaultProps}
        logoUrl="http://localhost:3845/assets/test.png"
        logoAlt="Test Logo"
      />,
    );

    const logo = screen.getByAltText("Test Logo");
    expect(logo).toBeInTheDocument();
  });

  it("draws the community's mark without a logo, or when its logo breaks", () => {
    const { rerender } = render(
      <Rule {...defaultProps} communityName="Elm Street" />,
    );
    expect(screen.getByText("E")).toBeInTheDocument();

    rerender(
      <Rule
        {...defaultProps}
        communityName="Elm Street"
        logoUrl="/api/uploads/gone"
        logoAlt="Elm Street"
      />,
    );
    expect(screen.queryByText("E")).not.toBeInTheDocument();
    fireEvent.error(screen.getByAltText("Elm Street"));
    expect(screen.getByText("E")).toBeInTheDocument();
  });

  it("shows the Recommended tag on a collapsed card", () => {
    render(<Rule {...defaultProps} hasRecommendedTag />);

    expect(screen.getByText("RECOMMENDED")).toBeInTheDocument();
  });

  it("does not show the Recommended tag on an expanded card", () => {
    render(<Rule {...defaultProps} hasRecommendedTag expanded categories={[]} />);

    expect(screen.queryByText("RECOMMENDED")).not.toBeInTheDocument();
  });

  it("renders name, logo upload, and description fields when hasNameField is set", () => {
    const onNameChange = vi.fn();
    const onDescriptionChange = vi.fn();
    const onLogoClick = vi.fn();
    render(
      <Rule
        title=""
        interactive={false}
        expanded
        hasNameField
        nameValue=""
        nameLabel="Community name"
        namePlaceholder="Enter community name"
        onNameChange={onNameChange}
        descriptionLabel="What does your community do?"
        descriptionPlaceholder="Describe your community"
        descriptionHelperText="Optional"
        onDescriptionChange={onDescriptionChange}
        onLogoClick={onLogoClick}
        logoUploadAriaLabel="Add a logo"
      />,
    );

    expect(screen.getByLabelText("Community name")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Enter community name")).toBeInTheDocument();
    expect(
      screen.getByLabelText("What does your community do?"),
    ).toBeInTheDocument();
    expect(screen.getByText("Optional")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Add a logo" }));
    expect(onLogoClick).toHaveBeenCalledTimes(1);
  });
});
