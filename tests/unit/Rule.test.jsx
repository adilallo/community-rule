import {
  renderWithProviders as render,
  screen,
  fireEvent,
} from "../utils/test-utils";
import { describe, it, expect, vi } from "vitest";
import Rule from "../../app/components/cards/Rule";

describe("Rule Component", () => {
  const defaultProps = {
    title: "Test Rule",
    description: "This is a test rule description",
  };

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

  it("keeps bottom links and names the overlay link with ariaLabel", () => {
    const onInvite = vi.fn();
    render(
      <Rule
        {...defaultProps}
        href="/create/completed?ruleId=rule-1"
        ariaLabel="Garden coop"
        hasBottomLinks
        bottomLinks={[{ id: "invite", label: "Invite your members", onClick: onInvite }]}
      />,
    );

    expect(
      screen.getByRole("link", { name: "Garden coop" }),
    ).toHaveAttribute("href", "/create/completed?ruleId=rule-1");
    fireEvent.click(screen.getByRole("button", { name: "Invite your members" }));
    expect(onInvite).toHaveBeenCalledTimes(1);
  });

  it("applies hover effects correctly", () => {
    render(<Rule {...defaultProps} onClick={() => {}} />);

    const card = screen.getByRole("button");
    expect(card).toHaveClass(
      "hover:shadow-[0px_0px_64px_0px_rgba(0,0,0,0.15)]",
      "transition-shadow",
    );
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

  it("applies proper sizing for expanded states", () => {
    render(<Rule {...defaultProps} expanded={true} size="L" />);

    const card = screen.getByRole("article");
    expect(card).toHaveClass("w-[568px]");
  });

  it("fluidWidth expanded cards fill the container", () => {
    render(<Rule {...defaultProps} expanded={true} size="L" fluidWidth />);

    const card = screen.getByRole("article");
    expect(card).not.toHaveClass("w-[568px]");
    expect(card).toHaveClass("w-full");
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

  it("applies proper border and shadow classes", () => {
    render(<Rule {...defaultProps} />);

    const card = screen.getByRole("article");
    expect(card).toHaveClass("shadow-[0px_0px_48px_0px_rgba(0,0,0,0.1)]");
    expect(card).toHaveClass("rounded-[var(--radius-300)]");
  });

  it("maintains proper heading structure", () => {
    render(<Rule {...defaultProps} />);

    const heading = screen.getByRole("heading", { level: 3 });
    expect(heading).toHaveTextContent("Test Rule");
    expect(heading.tagName).toBe("H3");
  });

  it("applies proper font classes for title", () => {
    render(<Rule {...defaultProps} size="L" />);

    const heading = screen.getByRole("heading", { level: 3 });
    // Check for responsive font classes - at 1440px+ it should have font-bricolage-grotesque and X Large Heading
    expect(heading?.className).toMatch(
      /min-\[1440px\]:font-bricolage-grotesque/,
    );
    expect(heading?.className).toMatch(/min-\[1440px\]:text-x-large-heading/);
  });

  it("applies template-grid title and description type scales", () => {
    render(
      <Rule
        {...defaultProps}
        templateGridFigmaShell
        description="Important decisions require unanimous agreement."
      />,
    );

    const heading = screen.getByRole("heading", { level: 3 });
    expect(heading).toHaveClass("font-bricolage-grotesque");
    expect(heading.className).toMatch(/max-\[639px\]:text-small-heading/);
    expect(heading.className).toMatch(
      /min-\[640px\]:max-\[767px\]:text-x-large-heading/,
    );
    expect(heading.className).toMatch(
      /min-\[768px\]:max-\[1023px\]:text-small-heading/,
    );
    expect(heading.className).toMatch(/min-\[1024px\]:text-x-large-heading/);
    expect(heading.className).not.toMatch(/text-x-small-heading/);

    const description = screen.getByText(
      "Important decisions require unanimous agreement.",
    );
    expect(description.className).toMatch(/max-\[639px\]:text-small-label/);
    expect(description.className).toMatch(
      /min-\[640px\]:max-\[767px\]:text-large-label/,
    );
    expect(description.className).toMatch(
      /min-\[768px\]:max-\[1023px\]:text-small-label/,
    );
    expect(description.className).toMatch(/min-\[1024px\]:text-large-label/);
    expect(description.className).not.toMatch(/text-x-small-label/);
  });

  it("renders expanded state with categories", () => {
    const categories = [
      {
        name: "Values",
        chipOptions: [
          { id: "v1", label: "Consciousness", state: "unselected" },
        ],
      },
    ];
    render(<Rule {...defaultProps} expanded={true} categories={categories} />);

    expect(screen.getByText("Values")).toBeInTheDocument();
    const description = screen.getByText("This is a test rule description");
    expect(
      description.compareDocumentPosition(screen.getByText("Values")) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).not.toBe(0);
    expect(description.parentElement).toHaveClass("border-b");
  });

  it("pins the description under categories when descriptionAtBottom is set", () => {
    const categories = [
      {
        name: "Values",
        chipOptions: [
          { id: "v1", label: "Consciousness", state: "unselected" },
        ],
      },
    ];
    render(
      <Rule
        {...defaultProps}
        expanded={true}
        descriptionAtBottom
        categories={categories}
      />,
    );

    const description = screen.getByText("This is a test rule description");
    expect(
      screen.getByText("Values").compareDocumentPosition(description) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).not.toBe(0);
    expect(description.parentElement).toHaveClass("border-t");
    expect(description.parentElement).not.toHaveClass("border-b");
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

  it("renders with community initials fallback", () => {
    render(<Rule {...defaultProps} communityInitials="CE" />);

    expect(screen.getByText("CE")).toBeInTheDocument();
  });

  it("shows template recommended tag when collapsed and recommended is true", () => {
    render(<Rule {...defaultProps} recommended />);

    expect(screen.getByText("RECOMMENDED")).toBeInTheDocument();
  });

  it("does not show template recommended tag when expanded", () => {
    render(<Rule {...defaultProps} recommended expanded categories={[]} />);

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
