import { beforeEach, describe, expect, it, vi } from "vitest";
import { RULE_VISIBILITY } from "../../lib/ruleVisibility";
import completedRules from "../../messages/en/pages/useCasesCompletedRules.json";
import {
  PILOT_RULE_TITLES,
  seedPilotRules,
} from "../../prisma/seed/pilotRules";

const findManyMock = vi.fn();
const updateManyMock = vi.fn();
const createMock = vi.fn();

const mayWrite = {
  userId: null,
  deletingSince: null,
  OR: [{ seeded: true }, { claimTokenHash: null }],
};

function prismaStub() {
  return {
    publishedRule: {
      findMany: findManyMock,
      updateMany: updateManyMock,
      create: createMock,
    },
  };
}

beforeEach(() => {
  findManyMock.mockReset();
  updateManyMock.mockReset();
  createMock.mockReset();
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
          ...mayWrite,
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
    expect(updateManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "fnb-old", ...mayWrite },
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

    expect(updateManyMock).toHaveBeenCalledWith({
      where: { id: "bsm-1", ...mayWrite },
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
      where: { id: { in: ["mac-extra"] }, ...mayWrite },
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
    expect(updateManyMock).not.toHaveBeenCalled();
    expect(createMock).toHaveBeenCalledTimes(3);
    expect(createMock.mock.calls[0][0]).toEqual(
      expect.objectContaining({
        data: expect.objectContaining({ userId: null }),
      }),
    );
  });

  describe("against stored rows", () => {
    const [mutualAid, foodNotBombs, medics] = PILOT_RULE_TITLES;
    const oldMedics = "Boulder Street Medics";
    type Row = {
      id: string;
      title: string;
      userId: string | null;
      summary: string;
      document: unknown;
      visibility: string;
      communityLocation: string | null;
      orgType: string | null;
      seeded: boolean;
      claimTokenHash: string | null;
      deletingSince: Date | null;
      createdAt: number;
    };
    let rows: Row[];

    const guestRule = (over: Partial<Row> = {}): Row => ({
      id: "guest",
      title: medics,
      userId: null,
      summary: "Ours",
      document: { sections: [] },
      visibility: RULE_VISIBILITY.private,
      communityLocation: null,
      orgType: null,
      seeded: false,
      claimTokenHash: "a-guest-browser",
      deletingSince: null,
      createdAt: 1,
      ...over,
    });
    const pilotRow = (over: Partial<Row> = {}) =>
      guestRule({
        id: "pilot",
        title: oldMedics,
        seeded: true,
        visibility: RULE_VISIBILITY.public_and_featured,
        claimTokenHash: null,
        createdAt: 2,
        ...over,
      });

    /** Applies the seed's own conditions, so a looser one would reach other rows. */
    function matches(row: Row, where: Record<string, unknown>): boolean {
      return Object.entries(where).every(([key, wanted]) => {
        if (key === "OR") {
          return (wanted as Record<string, unknown>[]).some((either) =>
            matches(row, either),
          );
        }
        const value = row[key as keyof Row];
        const list = (wanted as { in?: unknown[] } | null)?.in;
        return list ? list.includes(value) : value === wanted;
      });
    }

    const row = (id: string) => rows.find((one) => one.id === id);
    const featuredMedics = () =>
      rows.filter(
        ({ title, visibility }) =>
          [medics, oldMedics].includes(title) &&
          visibility === RULE_VISIBILITY.public_and_featured,
      );
    const seed = () => seedPilotRules(prismaStub() as never);

    beforeEach(async () => {
      rows = [];
      findManyMock.mockImplementation(async ({ where }) =>
        rows
          .filter((one) => matches(one, where))
          .sort(
            (a, b) =>
              Number(b.seeded) - Number(a.seeded) || a.createdAt - b.createdAt,
          )
          .map((one) => ({ ...one })),
      );
      updateManyMock.mockImplementation(async ({ where, data }) => {
        const found = rows.filter((one) => matches(one, where));
        for (const one of found) Object.assign(one, data);
        return { count: found.length };
      });
      createMock.mockImplementation(async ({ data }) => {
        const made = {
          deletingSince: null,
          ...data,
          id: `new-${rows.length}`,
          createdAt: 9,
        };
        rows.push(made);
        return { id: made.id };
      });
      await seed();
      rows = rows.filter(({ title }) => title !== medics);
      expect(rows.map(({ title }) => title)).toEqual([mutualAid, foodNotBombs]);
      vi.clearAllMocks();
    });

    /** Lets someone take the row between two of the seed's own calls. */
    function takeBeforeWrite(id: string, writeNumber: number) {
      const write = updateManyMock.getMockImplementation()!;
      let calls = 0;
      updateManyMock.mockImplementation(async (args) => {
        calls += 1;
        if (calls === writeNumber) {
          Object.assign(row(id)!, { userId: "member", claimTokenHash: null });
        }
        return write(args);
      });
    }

    it.each([oldMedics, medics])(
      "renames the seeded row and leaves a guest's own %s alone",
      async (title) => {
        const guest = guestRule({ title });
        rows.push({ ...guest }, pilotRow({ claimTokenHash: "first-browser" }));

        const first = await seed();

        expect(first.action).toBe("updated");
        expect(first.ids[2]).toBe("pilot");
        expect(createMock).not.toHaveBeenCalled();
        expect(row("pilot")).toMatchObject({
          title: medics,
          claimTokenHash: null,
          document: completedRules.boulderCountyStreetMedics.document,
        });
        expect(featuredMedics().map(({ id }) => id)).toEqual(["pilot"]);
        expect(row("guest")).toEqual(guest);

        vi.clearAllMocks();
        expect((await seed()).action).toBe("unchanged");
        expect(updateManyMock).not.toHaveBeenCalled();
      },
    );

    it("makes its own row when only a guest's has the name", async () => {
      const guest = guestRule();
      rows.push({ ...guest });
      expect((await seed()).action).toBe("created");
      expect(row("guest")).toEqual(guest);
      expect(featuredMedics()).toHaveLength(1);
    });

    it.each([oldMedics, medics])(
      "neither renames nor rewrites a Rule named %s that is being deleted",
      async (title) => {
        const deleting = pilotRow({
          title,
          visibility: RULE_VISIBILITY.private,
          deletingSince: new Date(),
        });
        rows.push({ ...deleting });

        expect((await seed()).action).toBe("created");

        expect(row("pilot")).toEqual(deleting);
        expect(featuredMedics()).toHaveLength(1);
      },
    );

    it("picks the seeded row before an older one without a claim", async () => {
      rows.push(guestRule({ id: "older", claimTokenHash: null }), pilotRow());
      expect((await seed()).ids[2]).toBe("pilot");
      expect(row("older")).toMatchObject({ summary: "Ours" });
    });

    it("looks again when the chosen row gets an owner, and takes the next one", async () => {
      rows.push(
        pilotRow({ claimTokenHash: "first-browser" }),
        pilotRow({ id: "second", createdAt: 3 }),
      );
      takeBeforeWrite("pilot", 1);

      const result = await seed();

      expect(result.ids[2]).toBe("second");
      expect(createMock).not.toHaveBeenCalled();
      expect(row("pilot")).toMatchObject({
        userId: "member",
        title: oldMedics,
        summary: "Ours",
      });
    });

    it("looks again before it makes a new row", async () => {
      rows.push(pilotRow({ claimTokenHash: "first-browser" }));
      takeBeforeWrite("pilot", 1);

      const result = await seed();

      expect(createMock).toHaveBeenCalledTimes(1);
      expect(createMock.mock.invocationCallOrder[0]).toBeGreaterThan(
        findManyMock.mock.invocationCallOrder[3],
      );
      expect(row(result.ids[2])).toMatchObject({ userId: null, title: medics });
      expect(row("pilot")).toMatchObject({ userId: "member", summary: "Ours" });
    });

    it("leaves an extra row alone when it gets an owner before it is hidden", async () => {
      rows.push(
        pilotRow(),
        pilotRow({ id: "extra", claimTokenHash: "browser", createdAt: 3 }),
      );
      takeBeforeWrite("extra", 2);

      await seed();

      expect(row("pilot")).toMatchObject({ title: medics });
      expect(row("extra")).toMatchObject({
        userId: "member",
        visibility: RULE_VISIBILITY.public_and_featured,
      });
    });

    it("says unchanged when the only extra row was taken in time", async () => {
      rows.push(pilotRow());
      await seed();
      rows.push(pilotRow({ id: "extra", claimTokenHash: "b", createdAt: 3 }));
      updateManyMock.mockClear();
      takeBeforeWrite("extra", 1);
      expect((await seed()).action).toBe("unchanged");
    });

    it("stops with an error, and no second Rule, when every try is lost", async () => {
      rows.push(pilotRow());
      updateManyMock.mockResolvedValue({ count: 0 });

      await expect(seed()).rejects.toThrow(/Boulder County Street Medics/);

      expect(updateManyMock).toHaveBeenCalledTimes(3);
      expect(createMock).not.toHaveBeenCalled();
    });
  });
});
