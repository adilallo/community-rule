import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "../utils/test-utils";

const findFirst = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", async (original) => ({
  ...(await original<object>()),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));
vi.mock("../../lib/server/db", () => ({
  prisma: { archivedRule: { findFirst } },
}));

import ArchivedRulePage, {
  generateMetadata,
} from "../../app/(marketing)/archive/[id]/page";
import { MASKED_EMAIL, readOldRules } from "../../lib/server/oldRules";
import { NOT_FOUND_METADATA } from "../../lib/siteMetadata";

const RULE = {
  id: "1600000000001",
  title: "Fern Street Garden",
  summary: "How we share the garden.",
  modules: [
    {
      name: "Petition",
      kind: null,
      text: "",
      settings: [],
      modules: [],
    },
    {
      name: "Council",
      kind: "structure",
      text: "<b>Five</b> people.",
      settings: [{ name: "Quorum", value: "3" }],
      modules: [
        {
          name: "Voting",
          kind: "decision",
          text: "By hand.",
          settings: [{ name: "Who", value: "Members" }],
          modules: [
            { name: "", kind: null, text: "Twice.", settings: [], modules: [] },
          ],
        },
      ],
    },
    {
      name: "Values",
      kind: "culture",
      text: "Care.",
      settings: [],
      modules: [],
    },
  ],
};

const props = (id: string) => ({ params: Promise.resolve({ id }) });

describe("a Rule from the earlier site", () => {
  beforeEach(() => {
    vi.stubEnv("CLOUDRON_POSTGRESQL_URL", "postgresql://test.invalid/none");
    findFirst.mockReset().mockResolvedValue(RULE);
  });

  it("shows all of it as plain text, and nothing to edit", async () => {
    renderWithProviders(await ArchivedRulePage(props(RULE.id)));
    const [page] = screen.getAllByRole("article");
    expect(
      screen.getByRole("heading", { level: 1, name: RULE.title }),
    ).toBeInTheDocument();
    expect(within(page).getByText(RULE.summary)).toBeInTheDocument();
    expect(
      within(page).getByText(/published on the earlier CommunityRule site/),
    ).toBeInTheDocument();
    expect(within(page).getByText("<b>Five</b> people.")).toBeInTheDocument();
    expect(
      screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
    ).toEqual(["Culture", "Structure", "Modules"]);
    expect(
      screen.getAllByRole("heading", { level: 4 }).map((h) => h.textContent),
    ).toEqual(["Quorum", "Voting", "Voting / Untitled"]);
    expect(within(page).getByText("Who: Members")).toBeInTheDocument();
    expect(within(page).queryByRole("textbox")).toBeNull();
    expect(within(page).queryByRole("link")).toBeNull();
  });

  it("has a name when the Rule has none", async () => {
    findFirst.mockResolvedValue({
      ...RULE,
      title: "",
      summary: "",
      modules: [],
    });
    renderWithProviders(await ArchivedRulePage(props(RULE.id)));
    expect(
      screen.getByRole("heading", { level: 1, name: "Untitled" }),
    ).toBeInTheDocument();
  });

  it("stays out of search engines", async () => {
    expect(await generateMetadata(props(RULE.id))).toMatchObject({
      title: RULE.title,
      robots: { index: false, follow: false },
    });
  });

  it.each(['"robin fern"@example.org', '"robin\\"fern"@example.org'])(
    "shows no part of %s after an import, on the page or about it",
    async (address) => {
      const line = JSON.stringify({
        rule_id: RULE.id,
        deleted: 0,
        name: `Garden of ${address}`,
        summary: `Questions go to ${address}.`,
        modules: [{ name: "Council", summary: `Ask ${address}.` }],
      });
      const [rule] = readOldRules(new TextEncoder().encode(line)).rules;
      findFirst.mockResolvedValue(rule);

      const metadata = await generateMetadata(props(RULE.id));
      expect(metadata.description).toBe(`Questions go to ${MASKED_EMAIL}.`);
      expect(JSON.stringify(metadata)).not.toMatch(/robin|fern|example\.org/);

      renderWithProviders(await ArchivedRulePage(props(RULE.id)));
      const [page] = screen.getAllByRole("article");
      expect(
        within(page).getByText(`Ask ${MASKED_EMAIL}.`),
      ).toBeInTheDocument();
      expect(page.outerHTML).not.toMatch(/robin|fern|example\.org/);
    },
  );

  it("asks only for Rules that were not removed", async () => {
    await ArchivedRulePage(props(RULE.id));
    expect(findFirst.mock.calls[0][0].where).toEqual({
      id: RULE.id,
      removedAt: null,
    });
  });

  it.each(["1600000000009", "unknown", "%00", "..%2Fprofile", "%E0%A4%A"])(
    "is the missing page for %s",
    async (id) => {
      findFirst.mockResolvedValue(null);
      await expect(ArchivedRulePage(props(id))).rejects.toThrow(
        "NEXT_NOT_FOUND",
      );
      expect(await generateMetadata(props(id))).toBe(NOT_FOUND_METADATA);
    },
  );

  it("is an error, not a missing page, when the database does not answer", async () => {
    findFirst.mockRejectedValue(new Error("no answer"));
    await expect(ArchivedRulePage(props(RULE.id))).rejects.toThrow("no answer");
  });
});
