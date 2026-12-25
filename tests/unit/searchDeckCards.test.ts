import { describe, expect, it } from "vitest";
import { searchDeckCards } from "../../lib/create/searchDeckCards";

const CARDS = [
  { id: "sentence", label: "Signal", supportText: "Private group chats." },
  { id: "part", label: "Slack", part: "Day-to-day chat" },
  { id: "name", label: "Chat channels", part: "Day-to-day chat" },
  { id: "part-2", label: "Discord", part: "Day-to-day chat" },
  { id: "none", label: "Newsletter", supportText: "A monthly letter." },
];
const ids = (query: string) => searchDeckCards(CARDS, query).map((c) => c.id);

describe("searchDeckCards", () => {
  it("puts names first, then parts, then sentences, each in deck order", () => {
    expect(ids(" CHAT ")).toEqual(["name", "part", "part-2", "sentence"]);
  });

  it("returns every card in order when nothing is typed", () => {
    expect(ids("  ")).toEqual(CARDS.map((card) => card.id));
  });

  it("returns none when nothing matches", () => {
    expect(ids("potluck")).toEqual([]);
  });
});
