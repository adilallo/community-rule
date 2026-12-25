import { describe, expect, it, vi } from "vitest";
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
        "Only maya@example.com can edit this Rule. To suggest a change, come to the next meeting.",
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
        "Every Rule starts private. Only the people Juniper Street Food Share invites can read it until the person who holds the pen turns on a link. A Rule is public and featured only when a community asks us in writing.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Care")).toBeInTheDocument();
    expect(screen.getByText("Not yet agreed")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Record agreement" }),
    ).not.toBeInTheDocument();
  });

  it("shows the owner's words on how to suggest a change", () => {
    render(
      <InvitedRuleView
        {...baseProps}
        document={{ ...document, howToSuggestChanges: "Give Maya $& a note" }}
      />,
    );
    expect(
      screen.getByText(
        "Only maya@example.com can edit this Rule. To suggest a change: Give Maya $& a note.",
      ),
    ).toBeInTheDocument();
  });

  it("says the Rule is being deleted and offers nobody to ask", () => {
    render(
      <InvitedRuleView
        {...baseProps}
        document={{ ...document, howToSuggestChanges: "Give Maya a note" }}
        inviterEmail={null}
        ownerEmail={null}
        isBeingDeleted
      />,
    );
    expect(screen.getByText("This Rule is being deleted")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Nobody can change it any more. We are emailing you a PDF of it. After that you can no longer read it here.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Nobody, because it is being deleted"),
    ).toBeInTheDocument();
    expect(screen.getByText("Care")).toBeInTheDocument();
    expect(screen.queryByText(/To suggest a change/)).not.toBeInTheDocument();
    expect(screen.queryByText(/The person who invited you/)).toBeNull();
    // "Rule stays as it is" and "until the owner turns on a link" would be untrue.
    expect(screen.queryByText("Start a Rule from this one")).toBeNull();
    expect(
      screen.getAllByRole("button", { name: "Make a copy of this Rule" }),
    ).toHaveLength(1);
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
      screen.queryByRole("button", { name: "Record agreement" }),
    ).not.toBeInTheDocument();
  });
});
