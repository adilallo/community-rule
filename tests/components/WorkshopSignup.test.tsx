import "@testing-library/jest-dom/vitest";
import { describe, expect, it } from "vitest";
import { renderWithProviders as render, screen } from "../utils/test-utils";
import WorkshopHero from "../../app/components/sections/WorkshopHero";
import WorkshopOverview from "../../app/components/sections/WorkshopOverview";
import WorkshopSignup from "../../app/components/sections/WorkshopSignup";
import messages from "../../messages/en/index";

describe("Workshops page sections", () => {
  it("points every talk-to-a-facilitator button at the form", () => {
    render(
      <>
        <WorkshopHero />
        <WorkshopOverview />
      </>,
    );
    const links = screen.getAllByRole("link", { name: "Talk to a facilitator" });
    expect(links.length).toBeGreaterThanOrEqual(2);
    for (const link of links) {
      expect(link).toHaveAttribute("href", "#workshop-signup");
    }
    expect(links[0]).toHaveClass("self-start");
  });

  it("puts the form's address on its heading, which can take focus", () => {
    render(<WorkshopSignup issuedAt={Date.now() - 60_000} />);
    const heading = screen.getByRole("heading", {
      level: 2,
      name: messages.pages.workshops.signup.title,
    });
    expect(heading).toHaveAttribute("id", "workshop-signup");
    heading.focus();
    expect(heading).toHaveFocus();
  });

  it("shows the full field set, one optional marker, and the settled challenge line", () => {
    render(<WorkshopSignup issuedAt={Date.now() - 60_000} />);
    expect(screen.getByText("How many members?")).toBeInTheDocument();
    expect(screen.getByText("Members, member-owners or policyholders")).toBeInTheDocument();
    expect(screen.getByText("Your role")).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Choose a role" })).toBeInTheDocument();
    expect(
      screen.getByText("A big change ahead, such as a merger, a bylaw change or a new CEO or board chair"),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Optional")).toHaveLength(2);
    expect(screen.queryByText("What you want to take on.")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send to a facilitator" })).toBeInTheDocument();
  });

  it("tells a volunteer-run group that the kit needs no form, in a live region", () => {
    render(<WorkshopSignup issuedAt={Date.now() - 60_000} />);
    const note = screen.getByText(
      "The kit is free for volunteer-run communities and needs no form. You are still welcome to send this.",
    );
    expect(screen.getByRole("status")).toContainElement(note);
    expect(note).toHaveClass(
      "hidden",
      "group-has-[option[value=volunteer]:checked]:block",
    );
    expect(
      screen.getByRole("option", { name: "Volunteer-run group" }),
    ).toHaveValue("volunteer");
  });

  it("replaces the form with the large-organization confirmation and names no price", () => {
    render(
      <WorkshopSignup
        issuedAt={Date.now() - 60_000}
        schedulingUrl="https://calendar.example/workshop"
        initialStatus="sent"
        initialLarge
      />,
    );
    expect(screen.getAllByText(/two working days/).length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: "Choose a time" })).toHaveAttribute(
      "href",
      "https://calendar.example/workshop",
    );
    expect(screen.queryByText(/\$\d/)).not.toBeInTheDocument();
    expect(messages.pages.workshops.whoRunsIt.title).not.toMatch(/paid/);
  });
});
