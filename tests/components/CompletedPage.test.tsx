import { useSearchParams } from "next/navigation";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent } from "@testing-library/react";
import {
  renderWithProviders as render,
  screen,
  waitFor,
} from "../utils/test-utils";
import "@testing-library/jest-dom/vitest";
import { CompletedScreen } from "../../app/(app)/create/screens/completed/CompletedScreen";
import { CREATE_FLOW_LAST_PUBLISHED_KEY } from "../../lib/create/lastPublishedRule";
import {
  CREATE_FLOW_COMPLETED_CELEBRATE_QUERY,
  CREATE_FLOW_COMPLETED_CELEBRATE_VALUE,
} from "../../app/(app)/create/utils/flowSteps";
import { testRouter } from "../mocks/navigation";

const fetchPublishedRuleDetail = vi.hoisted(() => vi.fn());
const patchRuleAgreement = vi.hoisted(() => vi.fn());

vi.mock("../../lib/create/api", () => ({
  fetchPublishedRuleDetail: (...args: unknown[]) =>
    fetchPublishedRuleDetail(...args),
  patchRuleAgreement: (...args: unknown[]) => patchRuleAgreement(...args),
}));

const storedRuleFixture = {
  id: "rule-fixture-1",
  title: "Fixture Community Rule",
  summary: "A short summary for tests.",
  document: {
    sections: [
      {
        categoryName: "Values",
        entries: [
          {
            title: "Fixture value title",
            body: "Fixture value body text for the test document.",
          },
        ],
      },
      {
        categoryName: "Communication",
        entries: [
          {
            title: "Fixture channel",
            body: "How we talk to each other.",
          },
        ],
      },
    ],
  },
};

function mockSearchParams(record?: Record<string, string>) {
  vi.mocked(useSearchParams).mockReturnValue(
    new URLSearchParams(record ?? undefined) as NonNullable<
      ReturnType<typeof useSearchParams>
    >,
  );
}

describe("CompletedScreen", () => {
  beforeEach(() => {
    sessionStorage.removeItem(CREATE_FLOW_LAST_PUBLISHED_KEY);
    fetchPublishedRuleDetail.mockReset();
    patchRuleAgreement.mockReset();
    testRouter.replace.mockReset();
    mockSearchParams();
  });

  afterEach(() => {
    sessionStorage.removeItem(CREATE_FLOW_LAST_PUBLISHED_KEY);
  });

  it("renders without crashing", () => {
    render(<CompletedScreen />);
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  });

  it("shows no placeholder title or document when session is empty", () => {
    render(<CompletedScreen />);
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1.textContent).toBe("");
    expect(screen.queryByText("Values")).not.toBeInTheDocument();
  });

  it("keeps the heading in place while the Rule column scrolls", () => {
    sessionStorage.setItem(
      CREATE_FLOW_LAST_PUBLISHED_KEY,
      JSON.stringify(storedRuleFixture),
    );
    render(<CompletedScreen />);
    const heading = screen.getByRole("heading", {
      name: "Fixture Community Rule",
    });
    const column = heading.closest("div[class*='md:justify-center']");
    expect(column).toBeTruthy();
    expect(column.className).toMatch(/\bshrink-0\b/);
    const ruleColumn = screen
      .getByText("Fixture value title")
      .closest("div[class*='overflow-y-auto']");
    expect(ruleColumn?.className).toMatch(/overflow-y-auto/);
  });

  it("offers Ask an organizer under the finished Rule heading", () => {
    sessionStorage.setItem(
      CREATE_FLOW_LAST_PUBLISHED_KEY,
      JSON.stringify(storedRuleFixture),
    );
    render(<CompletedScreen />);
    expect(
      screen.getByRole("link", { name: "Tell an organizer what changed" }),
    ).toHaveAttribute("href", "/#ask-organizer");
  });

  it("renders header and document from sessionStorage", () => {
    sessionStorage.setItem(
      CREATE_FLOW_LAST_PUBLISHED_KEY,
      JSON.stringify(storedRuleFixture),
    );
    render(<CompletedScreen />);
    expect(
      screen.getByRole("heading", {
        name: "Fixture Community Rule",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("A short summary for tests.")).toBeInTheDocument();
    expect(screen.getByText("Values")).toBeInTheDocument();
    expect(screen.getByText("Communication")).toBeInTheDocument();
    expect(screen.getByText("Fixture value title")).toBeInTheDocument();
  });

  it("does not show post-publish toast without celebrate query", () => {
    render(<CompletedScreen />);
    expect(
      screen.queryByText(
        "Your sketch is ready",
      ),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(
        "This is what your community will see. Talk it through together to make it your Rule.",
      ),
    ).not.toBeInTheDocument();
  });

  it("shows copy-ready toast when copied query is set", () => {
    sessionStorage.setItem(
      CREATE_FLOW_LAST_PUBLISHED_KEY,
      JSON.stringify({
        ...storedRuleFixture,
        copiedFromTitle: "Juniper Street Food Share",
      }),
    );
    mockSearchParams({ copied: "1" });
    render(<CompletedScreen />);
    expect(screen.getByText("Your copy is ready")).toBeInTheDocument();
    expect(
      screen.getByText(
        "It started from Juniper Street Food Share’s Rule. Read it through and change what does not fit before you invite your members.",
      ),
    ).toBeInTheDocument();
  });

  it("shows post-publish toast in status region when celebrate query is set", () => {
    mockSearchParams({
      [CREATE_FLOW_COMPLETED_CELEBRATE_QUERY]:
        CREATE_FLOW_COMPLETED_CELEBRATE_VALUE,
    });
    render(<CompletedScreen />);
    expect(
      screen.getByText("Your sketch is ready"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "This is what your community will see. Talk it through together to make it your Rule.",
      ),
    ).toBeInTheDocument();
    const statusRegions = screen.getAllByRole("status");
    expect(statusRegions.length).toBeGreaterThanOrEqual(1);
    expect(
      statusRegions.some((el) =>
        el.textContent?.includes("Your sketch is ready"),
      ),
    ).toBe(true);
  });

  it("loads an owned Rule from ?ruleId= and stores it", async () => {
    fetchPublishedRuleDetail.mockResolvedValue({
      viewerIsOwner: true,
      rule: {
        id: "rule-owned",
        title: "QA Tenants Union",
        summary: "How we share the building.",
        document: storedRuleFixture.document,
        createdAt: "2026-11-01T00:00:00.000Z",
      },
    });
    mockSearchParams({ ruleId: "rule-owned" });
    render(<CompletedScreen />);

    expect(
      await screen.findByRole("heading", { name: "QA Tenants Union" }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(testRouter.replace).toHaveBeenCalledWith("/create/completed");
    });
    const stored = JSON.parse(
      sessionStorage.getItem(CREATE_FLOW_LAST_PUBLISHED_KEY) ?? "null",
    );
    expect(stored).toMatchObject({
      id: "rule-owned",
      title: "QA Tenants Union",
    });
  });

  it("shows the guest claim hint in the Rule column above Values", () => {
    sessionStorage.setItem(
      CREATE_FLOW_LAST_PUBLISHED_KEY,
      JSON.stringify({
        ...storedRuleFixture,
        guestBanner: "claimHint",
      }),
    );
    render(<CompletedScreen />);
    const banner = screen.getByText(
      "Log in to keep this Rule on your profile",
    );
    expect(banner.closest("[class*='fixed']")).toBeNull();
    const values = screen.getByText("Values");
    const ruleColumn = values.closest("div[class*='overflow-y-auto']");
    expect(ruleColumn).toBeTruthy();
    expect(ruleColumn?.contains(banner)).toBe(true);
    expect(
      banner.compareDocumentPosition(values) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("sends a non-owner ?ruleId= load to the reader page", async () => {
    fetchPublishedRuleDetail.mockResolvedValue({
      viewerIsOwner: false,
      rule: {
        id: "rule-other",
        title: "Someone else's Rule",
        summary: null,
        document: storedRuleFixture.document,
      },
    });
    mockSearchParams({ ruleId: "rule-other" });
    render(<CompletedScreen />);

    await waitFor(() => {
      expect(testRouter.replace).toHaveBeenCalledWith("/rules/rule-other");
    });
    expect(sessionStorage.getItem(CREATE_FLOW_LAST_PUBLISHED_KEY)).toBeNull();
  });

  it("shows not yet agreed and names the pen holder", () => {
    sessionStorage.setItem(
      CREATE_FLOW_LAST_PUBLISHED_KEY,
      JSON.stringify({
        ...storedRuleFixture,
        ownerEmail: "pen@example.org",
      }),
    );
    render(<CompletedScreen />);
    expect(screen.getByText("Not yet agreed")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Add the date your community agreed to this Rule and how it agreed.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Record agreement" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "pen@example.org holds the pen. Only that address can edit this Rule.",
      ),
    ).toBeInTheDocument();
  });

  it("saves agreement fields and shows the date", async () => {
    patchRuleAgreement.mockResolvedValue({
      ok: true,
      agreement: {
        recorded: true,
        date: "25 April 2027",
        how: "Show of hands",
      },
    });
    sessionStorage.setItem(
      CREATE_FLOW_LAST_PUBLISHED_KEY,
      JSON.stringify({
        ...storedRuleFixture,
        ownerEmail: "pen@example.org",
      }),
    );
    render(<CompletedScreen />);
    fireEvent.click(screen.getByRole("button", { name: "Record agreement" }));
    expect(
      await screen.findByRole("heading", { name: "Record your agreement" }),
    ).toBeInTheDocument();
    fireEvent.change(
      screen.getByLabelText("Date your community agreed"),
      { target: { value: "25 April 2027" } },
    );
    fireEvent.change(
      screen.getByLabelText("How your community agreed"),
      { target: { value: "Show of hands" } },
    );
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(
      await screen.findByText("Agreed 25 April 2027"),
    ).toBeInTheDocument();
    expect(screen.getByText("Show of hands")).toBeInTheDocument();
    expect(patchRuleAgreement).toHaveBeenCalledWith("rule-fixture-1", {
      date: "25 April 2027",
      how: "Show of hands",
    });
  });

  it("shows edited words from session without waiting for a reload", async () => {
    sessionStorage.setItem(
      CREATE_FLOW_LAST_PUBLISHED_KEY,
      JSON.stringify({
        ...storedRuleFixture,
        title: "Words after the edit",
        document: {
          sections: [
            {
              categoryName: "Values",
              entries: [
                {
                  title: "Edited value",
                  body: "New body after save.",
                },
              ],
            },
          ],
        },
      }),
    );
    fetchPublishedRuleDetail.mockResolvedValue({
      viewerIsOwner: true,
      rule: {
        id: "rule-fixture-1",
        title: "Words after the edit",
        summary: "A short summary for tests.",
        document: {
          sections: [
            {
              categoryName: "Values",
              entries: [
                {
                  title: "Edited value",
                  body: "New body after save.",
                },
              ],
            },
          ],
        },
        ownerEmail: "pen@example.org",
        agreement: { recorded: false, date: null, how: null },
      },
    });
    mockSearchParams({ ruleId: "rule-fixture-1" });
    render(<CompletedScreen />);
    expect(
      screen.getByRole("heading", { name: "Words after the edit" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Edited value")).toBeInTheDocument();
    await waitFor(() => {
      expect(fetchPublishedRuleDetail).toHaveBeenCalledWith("rule-fixture-1");
    });
  });
});
