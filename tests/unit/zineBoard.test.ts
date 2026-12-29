import { describe, expect, it } from "vitest";
import {
  THE_NINE,
  addPerson,
  areJoined,
  board,
  joinOrPart,
  movePerson,
  readBoard,
  removePerson,
  routesOf,
  type Board,
} from "../../app/(marketing)/blog/how-chaos-concentrates-control/_components/board";
import {
  chipSize,
  wiresOf,
} from "../../app/(marketing)/blog/how-chaos-concentrates-control/_components/wires";

const BLANK = board.getServerSnapshot().value;
const FIELD = { width: 1152, height: 680 };

const chain = (...ids: number[]): Board =>
  ids
    .slice(1)
    .reduce((now, id, index) => joinOrPart(now, ids[index], id), BLANK);

describe("the map of zine 007", () => {
  it("joins two people, and parts them in either order", () => {
    const joined = joinOrPart(BLANK, 1, 2);
    expect(areJoined(joined, 2, 1)).toBe(true);
    expect(joinOrPart(joined, 2, 1).lines).toEqual([]);
  });

  it("finds the person every route runs through", () => {
    const { busiest, through } = routesOf(THE_NINE);
    expect(busiest).toEqual([2]);
    expect(through.get(2)).toBeGreaterThan(0.8);
    expect(through.get(7)).toBe(0);
    expect(routesOf(BLANK).busiest).toEqual([]);
  });

  it("shares a route out when there are two as short", () => {
    const square = joinOrPart(chain(1, 2, 3, 4), 4, 1);
    const alone = { ...square, people: square.people.slice(0, 4) };
    const { through } = routesOf(alone);
    expect([1, 2, 3, 4].map((id) => through.get(id))).toEqual(
      Array(4).fill(1 / 6),
    );
  });

  it("counts who is cut off while somebody is away", () => {
    expect(routesOf(THE_NINE).cutOff).toEqual([]);
    expect(routesOf({ ...THE_NINE, away: 2 }).cutOff).toEqual([
      3, 4, 5, 6, 7, 8,
    ]);
    expect(routesOf({ ...THE_NINE, away: 7 }).cutOff).toEqual([]);
    expect(routesOf({ ...chain(1, 2, 3), away: 2 }).cutOff).toEqual([1, 3]);
  });

  it("keeps everybody on the board", () => {
    const { people } = movePerson(BLANK, 1, () => ({ x: 3, y: -1 }));
    expect(people[0]).toMatchObject({ x: 0.95, y: 0.05 });
  });

  it("names a newcomer who gives no initials after the next number", () => {
    const { people } = addPerson(removePerson(BLANK, 4), "  ");
    expect(people.at(-1)).toMatchObject({ id: 10, name: "M10" });
    expect(addPerson(BLANK, " RK ").people.at(-1)?.name).toBe("RK");
    expect(addPerson({ ...BLANK, people: [] }, "").people[0].name).toBe("M1");
  });

  it("takes the lines and the leave of a removed person along", () => {
    const { lines, away, people } = removePerson({ ...THE_NINE, away: 2 }, 2);
    expect(people).toHaveLength(8);
    expect(lines.flat()).not.toContain(2);
    expect(away).toBeNull();
  });

  it("reads what it can of a damaged board", () => {
    expect(readBoard(null)).toBeNull();
    expect(readBoard({ people: "M1" })).toBeNull();
    const ann = { id: 1, name: "Ann", x: 0.5, y: 9 };
    const bo = { id: 2, name: "Bo", x: 0.2, y: 0.2 };
    expect(
      readBoard({
        people: [ann, bo, { ...bo, name: "Bo again" }, { id: "3" }, null],
        lines: [[1, 2], [2, 1], [1, 1], [1, 7], [1], null],
        away: 7,
      }),
    ).toEqual({
      people: [{ ...ann, y: 0.95 }, bo],
      lines: [[1, 2]],
      away: null,
    });
  });

  it("draws the busiest person largest and the lines there red", () => {
    const routes = routesOf(THE_NINE);
    const [quiet, busy] = [THE_NINE.people[6], THE_NINE.people[1]];
    for (const narrow of [true, false]) {
      expect(chipSize(THE_NINE, routes, busy, narrow).width).toBeGreaterThan(
        chipSize(THE_NINE, routes, quiet, narrow).width,
      );
    }
    const wires = wiresOf(THE_NINE, routes, FIELD, false);
    expect(wires).toHaveLength(THE_NINE.lines.length);
    expect(wires.filter(({ busy: red }) => !red).map(({ key }) => key)).toEqual(
      expect.arrayContaining(["1-9", "3-4", "5-6"]),
    );
    expect(wires.filter(({ busy: red }) => red)).toHaveLength(8);
  });

  it("draws a line between two people in the same place", () => {
    const place = { x: 0.5, y: 0.5 };
    const same = movePerson(
      movePerson(chain(1, 2), 1, () => place),
      2,
      () => place,
    );
    const [{ path }] = wiresOf(same, routesOf(same), FIELD, false);
    expect(path).not.toContain("NaN");
  });
});
