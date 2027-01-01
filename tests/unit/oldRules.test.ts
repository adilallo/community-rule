import { describe, expect, it } from "vitest";
import type { ArchivedModule } from "../../lib/archivedRule";
import { MASKED_EMAIL, readOldRules } from "../../lib/server/oldRules";

type Row = Record<string, unknown>;

const row = (values: Row = {}): Row => ({
  rule_id: "1600000000001",
  time_stamp: "2020.9.13 12:26:40 UTC",
  name: "Fern Street Garden",
  summary: "How we share the garden.",
  modules: "[]",
  version: 3,
  deleted: 0,
  ...values,
});
const file = (...rows: unknown[]) =>
  new TextEncoder().encode(rows.map((r) => `${JSON.stringify(r)}\n`).join(""));
const read = (...rows: unknown[]) => readOldRules(file(...rows));
const modulesOf = (values: Row) => read(row(values)).rules[0].modules;

const part = (values: Partial<ArchivedModule>): ArchivedModule => ({
  name: "",
  kind: null,
  text: "",
  settings: [],
  modules: [],
  ...values,
});

describe("which Rules are kept", () => {
  it("leaves out deleted Rules, and ones that do not say", () => {
    const { deleted: _, ...silent } = row({ rule_id: "4" });
    const { rules, leftOut } = read(
      row({ rule_id: "1" }),
      row({ rule_id: "2", deleted: "0" }),
      row({ rule_id: "3", deleted: 1 }),
      silent,
      row({ rule_id: "5", deleted: null }),
      row({ rule_id: "6", deleted: false }),
      row({ rule_id: "7", deleted: "1" }),
      row({ rule_id: "", deleted: 0 }),
      row({ rule_id: "a/b", deleted: 0 }),
      row({ rule_id: null }),
      row({ rule_id: true }),
      row({ rule_id: ["8"] }),
      row({ rule_id: {} }),
    );
    expect(rules.map((rule) => rule.id)).toEqual(["1", "2"]);
    expect(leftOut).toBe(11);
  });

  it("keeps a number written as a number, and a name as a number", () => {
    expect(
      read(
        row({ rule_id: 1600000000000 }),
        row({ rule_id: "fern-street-garden" }),
      ).rules.map((rule) => rule.id),
    ).toEqual(["1600000000000", "fern-street-garden"]);
  });

  it("keeps the first of two lines with one number", () => {
    const { rules, repeated } = read(row(), row({ name: "Another" }));
    expect(rules.map((rule) => rule.title)).toEqual(["Fern Street Garden"]);
    expect(repeated).toBe(1);
  });

  it("takes nothing about the author along", () => {
    const text = JSON.stringify(
      read(
        row({
          creator_name: "Robin Example",
          creator_url: "https://robin.example",
          email: "robin@example.org",
        }),
      ),
    );
    expect(text).not.toMatch(/robin/i);
  });

  it.each([
    ["a line cut short", '{"rule_id":"1","deleted":0}\n{"rule_id":"2","na'],
    ["a list", '{"rule_id":"1","deleted":0}\n[1]'],
    ["a line without a number", '{"rule_id":"1","deleted":0}\n{"deleted":0}'],
  ])("refuses a file with %s, and names the line only", (_, text) => {
    expect(() => readOldRules(new TextEncoder().encode(text))).toThrow(
      /^Line 2 of the file cannot be read\.$/,
    );
  });

  it("refuses a file in another character set", () => {
    expect(() => readOldRules(new Uint8Array([0x7b, 0xe9, 0x7d]))).toThrow(
      "The file is not UTF-8 text.",
    );
  });
});

describe("the parts of a newer Rule", () => {
  const council = {
    moduleID: "council",
    name: "Council",
    icon: "/assets/icon.svg",
    summary: "Five people.\n\nThey meet monthly.",
    config: { Quorum: "3", Size: 5, Open: true, Empty: "" },
    type: "structure",
    modules: [{ name: "Voting", summary: "By hand.", type: "decision" }],
  };
  const wanted = part({
    name: "Council",
    kind: "structure",
    text: "Five people.\n\nThey meet monthly.",
    settings: [
      { name: "Quorum", value: "3" },
      { name: "Size", value: "5" },
      { name: "Open", value: "true" },
    ],
    modules: [part({ name: "Voting", kind: "decision", text: "By hand." })],
  });

  it.each([
    ["text", JSON.stringify([council])],
    ["a list", [council]],
    ["text inside text", JSON.stringify(JSON.stringify([council]))],
  ])("are read from %s", (_, modules) => {
    expect(modulesOf({ modules })).toEqual([wanted]);
  });

  it("keep what looks like a tag, because the old page showed it", () => {
    expect(
      modulesOf({
        modules: [{ name: "<name>", summary: "a <b>c</b> &amp; d" }],
      }),
    ).toEqual([part({ name: "<name>", text: "a <b>c</b> & d" })]);
  });

  it("have no kind when the kind is not one of the four", () => {
    expect(
      modulesOf({ modules: [{ name: "A", type: "constructor" }] }),
    ).toEqual([part({ name: "A" })]);
  });
});

describe("the parts of an older Rule", () => {
  it("are found inside each other and around other tags", () => {
    expect(
      modulesOf({
        version: 2,
        modules: `
          <div><span class="module ui-draggable" id="m1" draggable="true">
            <span id="module-name" title="Five people.<br>They meet &amp; talk.">Council</span>
            <img src="x.svg" title="More info" onerror="alert(1)">
            <span class="module"><span id="module-name" title='a "quote"'><b>Vo</b>ting</span></span>
          </span></div>
          <span class="module"><span id="module-name">Petition</span></span>`,
      }),
    ).toEqual([
      part({
        name: "Council",
        text: "Five people.\nThey meet & talk.",
        modules: [part({ name: "Voting", text: 'a "quote"' })],
      }),
      part({ name: "Petition" }),
    ]);
  });

  it("keep words that stand outside them, without scripts or styles", () => {
    expect(
      modulesOf({
        modules:
          "<h2>Membership</h2><p>Anyone<br>may join.</p><script>alert(1)</script><style>p{}</style><ul><li>One</li><li>Two</li></ul>",
      }),
    ).toEqual([part({ text: "Membership\n\nAnyone\nmay join.\n\nOne\nTwo" })]);
  });

  it("add what was written in the text field", () => {
    expect(
      modulesOf({
        modules: "",
        rulewriter:
          '<p>See <a href="https://example.org/a">our page</a>, not <a href="javascript:alert(1)">this</a>.</p>',
      }),
    ).toEqual([
      part({ text: "See our page (https://example.org/a), not this." }),
    ]);
  });
});

describe("email addresses", () => {
  const address = "robin.fern+garden@mail.example.org";

  it("are masked wherever they were written", () => {
    const { rules, maskedEmails } = read(
      row({
        name: `Ask ${address}`,
        summary: `<${address}>, or ROBIN@EXAMPLE.ORG.`,
        modules: [
          {
            name: address,
            summary: `x ${address} y`,
            config: { [address]: [address, { to: address }] },
            modules: [{ name: "In", summary: address }],
          },
        ],
        rulewriter: `<a href="https://example.org/?to=${address}">robin<b>@</b>example.org</a>`,
      }),
    );
    expect(JSON.stringify(rules)).not.toMatch(/robin/i);
    expect(rules[0].title).toBe(`Ask ${MASKED_EMAIL}`);
    expect(rules[0].summary).toBe(`<${MASKED_EMAIL}>, or ${MASKED_EMAIL}.`);
    expect(maskedEmails).toBe(11);
  });

  it.each([
    "robin@example.org",
    "robin&#64;example.org",
    "robin＠example.org",
    "robin%40example.org",
    "robin [at] example [dot] org",
    "robin(at)example.org",
    "robin@exam\u200bple.org",
    "robin@exam\u00adple.org",
    "jörg@bücher.example",
    "r@1.example",
  ])("are masked when written as %j", (written) => {
    expect(read(row({ summary: written })).rules[0].summary).toBe(MASKED_EMAIL);
  });

  it.each([
    "Meet @ 5.30 pm",
    "@garden on the forum",
    "a@b",
    "We vote at example.org.",
    "3 @ 2.50",
  ])("are not seen in %j", (written) => {
    expect(read(row({ summary: written })).rules[0].summary).toBe(written);
  });

  it("are looked for quickly in a long text", () => {
    const long = `${"a.".repeat(200_000)} ${"x@".repeat(50_000)}`;
    const start = performance.now();
    read(row({ summary: long }));
    expect(performance.now() - start).toBeLessThan(5_000);
  });
});

describe("text", () => {
  it("loses characters that the database refuses or that hide words", () => {
    const { title, summary } = read(
      row({
        name: " \u202eFern\u0000 Street\ufeff ",
        summary: "One\r\nTwo   \r\n\r\n\r\n\r\nThree\ud800",
      }),
    ).rules[0];
    expect(title).toBe("Fern Street");
    expect(summary).toBe("One\nTwo\n\nThree�");
  });

  it("is empty when there is none", () => {
    const { rules, withoutParts } = read(
      row({ name: null, summary: null, modules: null }),
    );
    expect(rules[0]).toMatchObject({ title: "", summary: "", modules: [] });
    expect(withoutParts).toEqual(["1600000000001"]);
  });

  it("of one Rule that cannot be read stops no other", () => {
    let deep: Row = { name: "In" };
    for (let i = 0; i < 300; i += 1) deep = { name: "Out", modules: [deep] };
    const { rules, withoutParts } = read(
      row({ rule_id: "1", modules: [deep] }),
      row({ rule_id: "2", modules: "<div>".repeat(300) }),
      row({ rule_id: "3", modules: [{ name: "Council" }] }),
    );
    expect(rules.map((rule) => rule.title)).toEqual(
      Array(3).fill("Fern Street Garden"),
    );
    expect(withoutParts).toEqual(["1", "2"]);
  });
});
