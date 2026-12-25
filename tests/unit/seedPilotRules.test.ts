import { beforeEach, describe, expect, it, vi } from "vitest";
import { RULE_VISIBILITY } from "../../lib/ruleVisibility";
import completedRules from "../../messages/en/pages/useCasesCompletedRules.json";
import {
  PILOT_RULE_TITLES,
  seedPilotRules,
} from "../../prisma/seed/pilotRules";

const findManyMock = vi.fn();
const updateMock = vi.fn();
const updateManyMock = vi.fn();
const createMock = vi.fn();

function prismaStub() {
  return {
    publishedRule: {
      findMany: findManyMock,
      update: updateMock,
      updateMany: updateManyMock,
      create: createMock,
    },
  };
}

beforeEach(() => {
  findManyMock.mockReset();
  updateMock.mockReset();
  updateManyMock.mockReset();
  createMock.mockReset();
  updateMock.mockResolvedValue({});
  updateManyMock.mockResolvedValue({ count: 1 });
});

describe("seedPilotRules", () => {
  it("creates the three pilots as public and featured and does not write other titles", async () => {
    findManyMock.mockResolvedValue([]);
    createMock
      .mockResolvedValueOnce({ id: "mac-1" })
      .mockResolvedValueOnce({ id: "fnb-1" })
      .mockResolvedValueOnce({ id: "bsm-1" });

    const result = await seedPilotRules(prismaStub() as never);

    expect(result.titles).toEqual([...PILOT_RULE_TITLES]);
    expect(result.ids).toEqual(["mac-1", "fnb-1", "bsm-1"]);
    expect(findManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          title: { in: [PILOT_RULE_TITLES[0]] },
          userId: null,
          OR: [{ seeded: true }, { claimTokenHash: null }],
        },
      }),
    );
    expect(createMock).toHaveBeenCalledTimes(3);
    const created = createMock.mock.calls.map(
      (call) => call[0] as { data: { title: string; visibility: string } },
    );
    expect(created.map((call) => call.data.title)).toEqual([
      ...PILOT_RULE_TITLES,
    ]);
    expect(
      created.every(
        (call) => call.data.visibility === RULE_VISIBILITY.public_and_featured,
      ),
    ).toBe(true);
    expect(updateMock).not.toHaveBeenCalled();
    expect(updateManyMock).not.toHaveBeenCalled();
  });

  it("updates a renamed Food Not Bombs row in place", async () => {
    findManyMock
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        {
          id: "fnb-old",
          title: completedRules.foodNotBombs.title,
          summary: "old",
          document: { stale: true },
          visibility: RULE_VISIBILITY.private,
          communityLocation: null,
          orgType: null,
        },
      ])
      .mockResolvedValueOnce([]);
    createMock
      .mockResolvedValueOnce({ id: "mac-1" })
      .mockResolvedValueOnce({ id: "bsm-1" });

    const result = await seedPilotRules(prismaStub() as never);

    expect(result.action).toBe("created");
    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "fnb-old" },
        data: expect.objectContaining({
          title: "Boulder Food Not Bombs",
          visibility: RULE_VISIBILITY.public_and_featured,
        }),
      }),
    );
    expect(createMock).toHaveBeenCalledTimes(2);
  });

  it("does not rewrite a pilot that already matches", async () => {
    findManyMock
      .mockResolvedValueOnce([
        {
          id: "mac-1",
          title: PILOT_RULE_TITLES[0],
          summary: completedRules.mutualAidColorado.summary,
          document: completedRules.mutualAidColorado.document,
          visibility: RULE_VISIBILITY.public_and_featured,
          communityLocation: "Colorado",
          orgType: "mutualAid",
          seeded: true,
          claimTokenHash: null,
        },
      ])
      .mockResolvedValueOnce([
        {
          id: "fnb-1",
          title: PILOT_RULE_TITLES[1],
          summary: completedRules.foodNotBombs.summary,
          document: completedRules.foodNotBombs.document,
          visibility: RULE_VISIBILITY.public_and_featured,
          communityLocation: "Boulder",
          orgType: "mutualAid",
          seeded: true,
          claimTokenHash: null,
        },
      ])
      .mockResolvedValueOnce([
        {
          id: "bsm-1",
          title: PILOT_RULE_TITLES[2],
          summary: completedRules.boulderCountyStreetMedics.summary,
          document: completedRules.boulderCountyStreetMedics.document,
          visibility: RULE_VISIBILITY.public_and_featured,
          communityLocation: "Boulder",
          orgType: "mutualAid",
          seeded: true,
          claimTokenHash: null,
        },
      ]);

    const result = await seedPilotRules(prismaStub() as never);

    expect(result.action).toBe("unchanged");
    expect(createMock).not.toHaveBeenCalled();
    expect(updateMock).not.toHaveBeenCalled();
    expect(updateManyMock).not.toHaveBeenCalled();
  });

  it("clears a browser's claim on a pilot whose words already match", async () => {
    findManyMock
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        {
          id: "bsm-1",
          title: PILOT_RULE_TITLES[2],
          summary: completedRules.boulderCountyStreetMedics.summary,
          document: completedRules.boulderCountyStreetMedics.document,
          visibility: RULE_VISIBILITY.public_and_featured,
          communityLocation: "Boulder",
          orgType: "mutualAid",
          seeded: true,
          claimTokenHash: "hash-of-the-first-browser",
        },
      ]);
    createMock.mockResolvedValue({ id: "other" });

    await seedPilotRules(prismaStub() as never);

    expect(updateMock).toHaveBeenCalledWith({
      where: { id: "bsm-1" },
      data: expect.objectContaining({ claimTokenHash: null }),
    });
  });

  it("unpublishes a second featured copy of the same pilot title", async () => {
    findManyMock
      .mockResolvedValueOnce([
        {
          id: "mac-1",
          title: PILOT_RULE_TITLES[0],
          summary: completedRules.mutualAidColorado.summary,
          document: completedRules.mutualAidColorado.document,
          visibility: RULE_VISIBILITY.public_and_featured,
          communityLocation: "Colorado",
          orgType: "mutualAid",
          seeded: true,
          claimTokenHash: null,
        },
        {
          id: "mac-extra",
          title: PILOT_RULE_TITLES[0],
          summary: "copy",
          document: {},
          visibility: RULE_VISIBILITY.public_and_featured,
          communityLocation: null,
          orgType: null,
        },
      ])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);
    createMock
      .mockResolvedValueOnce({ id: "fnb-1" })
      .mockResolvedValueOnce({ id: "bsm-1" });

    await seedPilotRules(prismaStub() as never);

    expect(updateManyMock).toHaveBeenCalledWith({
      where: { id: { in: ["mac-extra"] } },
      data: { visibility: RULE_VISIBILITY.private },
    });
  });

  it("creates a catalog row instead of overwriting a member-owned Rule", async () => {
    findManyMock.mockResolvedValue([]);
    createMock
      .mockResolvedValueOnce({ id: "mac-catalog" })
      .mockResolvedValueOnce({ id: "fnb-catalog" })
      .mockResolvedValueOnce({ id: "bsm-catalog" });

    await seedPilotRules(prismaStub() as never);

    for (const call of findManyMock.mock.calls) {
      expect(call[0]).toEqual(
        expect.objectContaining({
          where: expect.objectContaining({ userId: null }),
        }),
      );
    }
    expect(updateMock).not.toHaveBeenCalled();
    expect(updateManyMock).not.toHaveBeenCalled();
    expect(createMock).toHaveBeenCalledTimes(3);
    expect(createMock.mock.calls[0][0]).toEqual(
      expect.objectContaining({
        data: expect.objectContaining({ userId: null }),
      }),
    );
  });

  describe("with a guest's own Rule named Boulder Street Medics", () => {
    const guestRule = {
      id: "guest-1",
      title: PILOT_RULE_TITLES[2],
      userId: null,
      summary: "Ours",
      document: { sections: [] },
      visibility: RULE_VISIBILITY.private,
      communityLocation: null,
      orgType: null,
      seeded: false,
      claimTokenHash: "a-guest-browser",
      createdAt: 1,
    };
    type Row = Omit<typeof guestRule, "claimTokenHash" | "visibility"> & {
      claimTokenHash: string | null;
      visibility: string;
    };

    /** Answers the seed's own query, so a looser one would find the guest's row. */
    function storeRows(rows: Row[]) {
      findManyMock.mockImplementation(({ where, orderBy }) => {
        const matches = (row: Row, conditions: Record<string, unknown>) =>
          Object.entries(conditions).every(
            ([key, value]) => row[key as keyof Row] === value,
          );
        return Promise.resolve(
          rows
            .filter(
              (row) =>
                where.title.in.includes(row.title) &&
                row.userId === where.userId &&
                where.OR.some((either: Record<string, unknown>) =>
                  matches(row, either),
                ),
            )
            .sort((a, b) => {
              for (const order of orderBy as Record<string, string>[]) {
                const [key, direction] = Object.entries(order)[0];
                const gap =
                  Number(a[key as keyof Row]) - Number(b[key as keyof Row]);
                if (gap !== 0) return direction === "asc" ? gap : -gap;
              }
              return 0;
            }),
        );
      });
      createMock.mockResolvedValue({ id: "new" });
    }

    const writtenIds = () => [
      ...updateMock.mock.calls.map(([{ where }]) => where.id),
      ...updateManyMock.mock.calls.flatMap(([{ where }]) => where.id.in),
    ];

    it("makes its own row and leaves the guest's alone", async () => {
      storeRows([guestRule]);
      await seedPilotRules(prismaStub() as never);
      expect(createMock).toHaveBeenCalledTimes(3);
      expect(writtenIds()).toEqual([]);
    });

    it("picks the seeded row before an older one without a claim", async () => {
      storeRows([
        { ...guestRule, id: "older", claimTokenHash: null },
        { ...guestRule, id: "pilot", seeded: true, createdAt: 2 },
      ]);
      const result = await seedPilotRules(prismaStub() as never);
      expect(result.ids[2]).toBe("pilot");
      expect(writtenIds()).toEqual(["pilot"]);
    });

    it("writes the seeded row, clears its claim and leaves the guest's alone", async () => {
      storeRows([
        guestRule,
        {
          ...guestRule,
          id: "pilot",
          seeded: true,
          visibility: RULE_VISIBILITY.public_and_featured,
          claimTokenHash: "the-first-browser",
          createdAt: 2,
        },
      ]);
      const result = await seedPilotRules(prismaStub() as never);
      expect(result.ids[2]).toBe("pilot");
      expect(writtenIds()).toEqual(["pilot"]);
      expect(updateMock.mock.calls[0][0].data).toMatchObject({
        claimTokenHash: null,
        document: completedRules.boulderCountyStreetMedics.document,
      });
    });
  });
});
