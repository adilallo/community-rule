import { describe, expect, it } from "vitest";
import { copiedNameNotice } from "../../lib/create/copiedNameNotice";
import copy from "../../messages/en/create/reviewAndComplete/completed.json";

const place = { categoryName: "Values", entryTitle: "Care" };
const notice = (hit: object) =>
  copiedNameNotice({ ...place, ...hit }, "Juniper Street Food Share", copy);

describe("copiedNameNotice", () => {
  it("speaks of one line, also for a copy stored before lines were counted", () => {
    const one = {
      title: "One line still mentions Juniper Street Food Share",
      description:
        "It is in Care under Values. Change it for your community before members read it.",
    };
    expect(notice({ lines: 1, isOneEntry: true })).toEqual(one);
    expect(notice({})).toEqual(one);
  });

  it("names the part of the name the line uses", () => {
    expect(notice({ lines: 1, name: "Juniper Street" }).title).toBe(
      "One line still mentions Juniper Street",
    );
  });

  it("gives the number of lines and where the first one is", () => {
    expect(notice({ lines: 14, isOneEntry: false })).toEqual({
      title: "14 lines still mention Juniper Street Food Share",
      description:
        "The first is in Care under Values. Change them for your community before members read them.",
    });
    expect(notice({ lines: 2, isOneEntry: true })).toEqual({
      title: "Two lines still mention Juniper Street Food Share",
      description:
        "They are in Care under Values. Change them for your community before members read them.",
    });
  });

  it("says that lines name people without naming them", () => {
    expect(
      notice({
        categoryName: "Membership",
        entryTitle: "Who does what",
        lines: 3,
        isOneEntry: true,
        namesPeople: true,
      }),
    ).toEqual({
      title: "Three lines still mention people on the Creative Team",
      description:
        "They are in Who does what. Change them for your community before members read them.",
    });
  });
});
