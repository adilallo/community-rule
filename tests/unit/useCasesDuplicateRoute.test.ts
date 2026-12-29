import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const isDatabaseConfiguredMock = vi.fn();
const createMock = vi.fn();
const getSessionUserMock = vi.fn();

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => isDatabaseConfiguredMock(),
}));

vi.mock("../../lib/server/db", () => ({
  prisma: {
    $transaction: (steps: Promise<unknown>[]) => Promise.all(steps),
    $executeRaw: async () => 1,
    publishedRule: {
      create: (...args: unknown[]) => createMock(...args),
      count: vi.fn().mockResolvedValue(0),
    },
  },
}));

vi.mock("../../lib/server/session", () => ({
  getSessionUser: () => getSessionUserMock(),
}));

import messages from "../../messages/en/index";
import * as completedRule from "../../lib/useCaseCompletedRule";
import {
  USE_CASE_DETAIL_SLUGS,
  useCaseContentKeyForSlug,
} from "../../lib/useCaseSyntheticPost";
import { pruneRateLimitKeys } from "../../lib/server/rateLimit";
import { POST } from "../../app/api/use-cases/[slug]/duplicate/route";

function makeRequest(slug: string, title = "Cedar Tenants") {
  return new NextRequest(`https://x.test/api/use-cases/${slug}/duplicate`, {
    method: "POST",
    body: JSON.stringify({ title }),
    headers: { "content-type": "application/json" },
  });
}

function makeContext(slug: string) {
  return { params: Promise.resolve({ slug }) };
}

beforeEach(() => {
  pruneRateLimitKeys(Infinity);
  isDatabaseConfiguredMock.mockReset();
  createMock.mockReset();
  getSessionUserMock.mockReset();
});

describe("POST /api/use-cases/[slug]/duplicate", () => {
  it("returns 401 when not signed in", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue(null);
    const res = await POST(
      makeRequest("food-not-bombs"),
      makeContext("food-not-bombs"),
    );
    expect(res.status).toBe(401);
  });

  it("returns 404 for an unknown slug", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue({ id: "u1", email: "a@b.c" });
    const res = await POST(
      makeRequest("unknown"),
      makeContext("unknown"),
    );
    expect(res.status).toBe(404);
    expect(createMock).not.toHaveBeenCalled();
  });

  it("asks for a name before it makes a copy", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue({ id: "u1", email: "a@b.c" });
    const res = await POST(
      makeRequest("food-not-bombs", "   "),
      makeContext("food-not-bombs"),
    );
    expect(res.status).toBe(400);
    expect(createMock).not.toHaveBeenCalled();
  });

  it.each(USE_CASE_DETAIL_SLUGS)(
    "copies %s under the typed name, without the group's name or description",
    async (slug) => {
      const fixture =
        messages.pages.useCasesCompletedRules[useCaseContentKeyForSlug(slug)];
      isDatabaseConfiguredMock.mockReturnValue(true);
      getSessionUserMock.mockResolvedValue({ id: "u1", email: "a@b.c" });
      createMock.mockImplementationOnce(async ({ data }) => ({
        ...data,
        id: "r-new",
        createdAt: new Date("2026-01-01T00:00:00Z"),
        updatedAt: new Date("2026-01-01T00:00:00Z"),
      }));

      const res = await POST(
        makeRequest(slug, " Cedar Tenants "),
        makeContext(slug),
      );

      expect(res.status).toBe(200);
      const { data } = createMock.mock.calls[0][0] as {
        data: Record<string, unknown>;
      };
      expect(data).toMatchObject({
        userId: "u1",
        title: "Cedar Tenants",
        summary: null,
        uneditedCopy: true,
        document: {
          sections: fixture.document.sections,
          methodSelections: {
            membership: expect.arrayContaining([
              expect.objectContaining({
                id: expect.any(String),
                label: expect.any(String),
              }),
            ]),
          },
          coreValues: expect.arrayContaining([
            expect.objectContaining({
              chipId: expect.any(String),
              label: expect.any(String),
            }),
          ]),
        },
      });
      expect(JSON.stringify(data)).not.toContain(fixture.summary);

      const { rule } = (await res.json()) as { rule: Record<string, unknown> };
      expect(rule).toMatchObject({
        id: "r-new",
        title: "Cedar Tenants",
        summary: null,
        document: data.document,
        copiedFromTitle: fixture.title,
      });
    },
  );

  it("points out the line that still names the other group", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue({ id: "u1", email: "a@b.c" });
    createMock.mockImplementationOnce(async ({ data }) => data);
    const res = await POST(
      makeRequest("mutual-aid-colorado"),
      makeContext("mutual-aid-colorado"),
    );
    const { rule } = (await res.json()) as { rule: Record<string, unknown> };
    expect(rule.copiedFromTitle).toBe("Mutual Aid Colorado");
    expect(rule.copiedNameHit).toMatchObject({ categoryName: "Values" });
  });

  it("looks for the short name a group goes by in its Rule", async () => {
    vi.spyOn(completedRule, "resolveUseCaseCompletedRule").mockReturnValueOnce({
      fixture: {
        title: "Fern Street Repair Network",
        shortName: "FSRN",
        document: {
          sections: [
            {
              categoryName: "Values",
              entries: [{ title: "Care", body: "FSRN lends its tools." }],
            },
          ],
        },
      },
    } as unknown as ReturnType<
      typeof completedRule.resolveUseCaseCompletedRule
    >);
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue({ id: "u1", email: "a@b.c" });
    createMock.mockImplementationOnce(async ({ data }) => data);
    const res = await POST(
      makeRequest("food-not-bombs"),
      makeContext("food-not-bombs"),
    );
    const { rule } = (await res.json()) as { rule: Record<string, unknown> };
    expect(rule.copiedNameHit).toEqual({
      categoryName: "Values",
      entryTitle: "Care",
      lines: 1,
      isOneEntry: true,
    });
  });
});
