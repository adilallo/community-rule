import { beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { renderWithProviders as render, screen } from "../utils/test-utils";
import "@testing-library/jest-dom/vitest";
import { InvitedRuleView } from "../../app/(app)/invite/_components/InvitedRuleView";
import { RULE_VISIBILITY } from "../../lib/ruleVisibility";
import { emptyRuleAgreement } from "../../lib/ruleAgreement";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: vi.fn(),
    push: vi.fn(),
    prefetch: vi.fn(),
    refresh: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
  }),
}));

const output = vi.hoisted(() => ({ pdf: vi.fn(), print: vi.fn() }));
vi.mock("../../lib/create/ruleExport", () => ({
  downloadStoredRuleAsPdf: output.pdf,
  printStoredRule: output.print,
}));

beforeEach(() => {
  output.pdf.mockReset().mockResolvedValue(undefined);
  output.print.mockReset().mockReturnValue(true);
});

const document = {
  sections: [
    {
      categoryName: "Values",
      entries: [
        {
          title: "Care",
          body: "We care for each other.",
        },
      ],
    },
  ],
};

const baseProps = {
  ruleId: "rule-1",
  title: "Juniper Street Food Share",
  summary: "Neighbors sharing food.",
  document,
  updatedAt: "2026-11-03T00:00:00.000Z",
  inviterEmail: "maya@example.com",
  ownerEmail: "maya@example.com",
  visibility: RULE_VISIBILITY.private,
  agreement: emptyRuleAgreement(),
  viewerEmail: "reader@example.com",
  countsSpoken: "one value and zero cards",
};

describe("InvitedRuleView", () => {
  it("names the inviter by email and offers Make a copy", () => {
    render(<InvitedRuleView {...baseProps} />);

    expect(
      screen.getByText("maya@example.com invited you to read this Rule"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Only maya@example.com can edit this Rule. Bring any change to the community.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Only maya@example.com can edit this Rule. You can read it and make a copy.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: "Make a copy of this Rule" })
        .length,
    ).toBeGreaterThan(0);
    expect(
      screen.getByText("Only people the community invites"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Every Rule starts private. Only the people Juniper Street Food Share invites can read it until the person who made it turns on a link that anyone can open. A Rule is public and featured only when a community asks us in writing.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Care")).toBeInTheDocument();
    expect(screen.getByText("Not yet agreed")).toBeInTheDocument();
    expect(
      screen.getByText(/has not said yet when it agreed to this Rule\.$/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Add when you agreed" }),
    ).not.toBeInTheDocument();
  });

  it("says anyone with the link can read it when the share link is on", () => {
    render(
      <InvitedRuleView
        {...baseProps}
        visibility={RULE_VISIBILITY.shared_by_link}
      />,
    );
    expect(
      screen.getByText("Anyone with the link can read the Rule"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Anyone with the link can read this Rule. They can pass it on.",
      ),
    ).toBeInTheDocument();
  });

  it("shows the recorded agreement without a Record control", () => {
    render(
      <InvitedRuleView
        {...baseProps}
        agreement={{
          recorded: true,
          date: "25 April 2027",
          how: "Show of hands at the April meeting.",
        }}
      />,
    );
    expect(screen.getByText("Agreed 25 April 2027")).toBeInTheDocument();
    expect(
      screen.getByText("Show of hands at the April meeting."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Add when you agreed" }),
    ).not.toBeInTheDocument();
  });

  it("closes the invitation message", async () => {
    render(<InvitedRuleView {...baseProps} />);

    await userEvent.click(
      screen.getByRole("button", { name: "Close this message" }),
    );
    expect(
      screen.queryByText("maya@example.com invited you to read this Rule"),
    ).not.toBeInTheDocument();
  });

  it("links to each section of the Rule", () => {
    const { container } = render(<InvitedRuleView {...baseProps} />);

    const href = screen
      .getByRole("link", { name: "Values" })
      .getAttribute("href");
    expect(container.querySelector(href!)).toHaveTextContent("Care");
  });

  it("shows the community's logo and the Rule's own color", () => {
    const { container } = render(
      <InvitedRuleView
        {...baseProps}
        document={{
          ...document,
          communityAvatarUrl:
            "/api/uploads/3f0f8f0e-6c0c-4a53-9d0b-3f1f2f3f4f5f",
          surfaceColor: "hsl(58, 94%, 89%)",
        }}
      />,
    );

    expect(
      container.querySelector(
        'img[src="/api/uploads/3f0f8f0e-6c0c-4a53-9d0b-3f1f2f3f4f5f"]',
      ),
    ).toBeInTheDocument();
    expect(
      (
        container.querySelector(".section-tint") as HTMLElement
      ).style.getPropertyValue("--section-surface"),
    ).toBe("hsl(58, 94%, 89%)");
  });

  it("says so when the PDF fails, and clears it when the next one works", async () => {
    output.pdf.mockRejectedValueOnce(new Error("no font"));
    render(<InvitedRuleView {...baseProps} />);

    const button = screen.getByRole("button", { name: "Download PDF" });
    await userEvent.click(button);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not export",
    );

    await userEvent.click(button);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("says how to allow a blocked print window", async () => {
    output.print.mockReturnValue(false);
    render(<InvitedRuleView {...baseProps} />);

    await userEvent.click(screen.getByRole("button", { name: "Print" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Allow pop-ups for this site, then choose Print again.",
    );
  });
});
