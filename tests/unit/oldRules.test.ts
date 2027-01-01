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
    '"robin fern"@example.org',
    '"robin.fern"@example.org',
    '"robin\\"fern"@example.org',
    '"robin\\\\"@example.org',
    '"robin@fern"@example.org',
    '"robin (x) fern" (at) example (dot) org',
    "&quot;robin fern&quot;@example.org",
    "&#34;robin fern&#x22;&commat;example&period;org",
    "&amp;quot;robin fern&amp;quot;@example.org",
    "robin&amp;#64;example.org",
    "robin&#64example.org",
    "robin&#x40garden.example",
    "&#34robin fern&#34&#0000000064example.org",
    "&ldquo;robin fern&rdquo;@example.org",
    "“robin fern”@example.org",
    "„robin fern“@example.org",
    '“robin fern"@example.org',
    '"robin fern”@example.org',
    '"robin “r” fern"@example.org',
    '\\"robin fern\\"@example.org',
    '\\"robin\\\\\\"fern\\"@example.org',
    "'robin fern'@example.org",
    "‘robin fern’@example.org",
    "«robin fern»@example.org",
    'robin."fern street"@example.org',
    '"robin fern".garden@example.org',
    "+robin@example.org",
    "/robin@example.org",
    "robin/@example.org",
    "ro/b%i`n@example.org",
    "!#$%&'*+-/=?^_`{|}~@example.org",
    "o’robin@example.org",
    "jo\u0308rg@bu\u0308cher.example",
    "robin\u{1f33f}@example.org",
    "robin\u200e@example.org",
    "robin(home)@example.org",
    "robin@(home)example.org",
    "robin @ example.org",
    '"robin fern" @ example.org',
    "robin@[192.0.2.1]",
    "robin@[IPv6:2001:db8::1]",
    '"robin fern"@[192.0.2.1]',
    "robin@my_garden.example.org",
    "robin@example。org",
  ])("are masked when written as %j", (written) => {
    expect(read(row({ summary: written })).rules[0].summary).toBe(MASKED_EMAIL);
  });

  it.each([
    "Meet @ 5.30 pm",
    "@garden on the forum",
    "a@b",
    "We vote at example.org.",
    "3 @ 2.50",
    'He said "meet" @ 5.30 pm',
    'He said "meet"@ noon, then "stay".',
    "Follow us @garden.example",
    "https://video.example/@fern.street",
    "https://maps.example/place/Fern+Street/@40.01,-105.27,15z",
    "Write to yourname@[your group]",
  ])("are not seen in %j", (written) => {
    expect(read(row({ summary: written })).rules[0].summary).toBe(written);
  });

  it.each(['"robin fern"@example.org', '"robin\\"fern"@example.org'])(
    "are masked with all of the name in every part of a Rule when written as %s",
    (written) => {
      const encoded = written.replaceAll('"', "&quot;");
      const { rules } = read(
        row({
          name: `Ask ${written}.`,
          summary: `He said "yes" to ${written}, and "no" to <${encoded}>.`,
          modules: [
            {
              name: written,
              summary: `"One" ${written} "two"`,
              config: {
                [written]: [written, { [written]: { to: [written] } }],
              },
            },
          ],
          rulewriter: `<p>"One" <b>${encoded}</b> "two"</p>`,
        }),
        row({
          rule_id: "2",
          modules: `<span class="module"><span id="module-name" title="Ask ${encoded}">${written}</span></span>`,
        }),
      );
      expect(JSON.stringify(rules)).not.toMatch(/robin|fern"|example\.org/);
      expect(rules[0].title).toBe(`Ask ${MASKED_EMAIL}.`);
      expect(rules[0].summary).toBe(
        `He said "yes" to ${MASKED_EMAIL}, and "no" to <${MASKED_EMAIL}>.`,
      );
      expect(rules[0].modules).toEqual([
        part({
          name: MASKED_EMAIL,
          text: `"One" ${MASKED_EMAIL} "two"`,
          settings: [
            {
              name: MASKED_EMAIL,
              value: `${MASKED_EMAIL}, {"${MASKED_EMAIL}":{"to":["${MASKED_EMAIL}"]}}`,
            },
          ],
        }),
        part({ text: `"One" ${MASKED_EMAIL} "two"` }),
      ]);
      expect(rules[1].modules).toEqual([
        part({ name: MASKED_EMAIL, text: `Ask ${MASKED_EMAIL}` }),
      ]);
    },
  );

  it("take no other words along when two name a setting's parts", () => {
    const shifts = { "robin@example.org": "Monday", "fern@example.org": 2 };
    const { rules } = read(
      row({ modules: [{ name: "Garden", config: { shifts } }] }),
    );
    expect(rules[0].modules[0].settings[0].value).toBe(
      `{"${MASKED_EMAIL}":"Monday","${MASKED_EMAIL}":2}`,
    );
  });

  it.each([
    ["words and @", `${"a.".repeat(200_000)} ${"x@".repeat(50_000)}`],
    ["opening quotes", '"'.repeat(400_000)],
    ["opening quotes before words", '"robin fern '.repeat(40_000)],
    ["curly quotes", "“robin”".repeat(50_000)],
    ["quotes before @", '"robin"@'.repeat(50_000)],
    ["bare quotes before @", '"@'.repeat(200_000)],
    ["escaped quotes", '\\"'.repeat(200_000)],
    ["one quote, then escaped ones", `"${'\\"'.repeat(200_000)}@`],
    ["backslashes", "\\".repeat(400_000)],
    ["quotes and dots", '".'.repeat(200_000)],
    ["escaped quotes and dots", '\\".'.repeat(130_000)],
    ["mixed quotes and dots", '"a”."a".'.repeat(50_000)],
    ["single quotes", "'a".repeat(200_000)],
    ["single quotes and dots", "'.".repeat(200_000)],
    ["spaces", " ".repeat(100_000)],
    ["symbols", "/%`+".repeat(100_000)],
    ["spaces around @", "robin @ 1.".repeat(40_000)],
    ["comments", "a(".repeat(200_000)],
    ["brackets", "a@[1.".repeat(80_000)],
    ["web addresses", "https://a/".repeat(40_000)],
    ["encoded numbers", "&#64".repeat(100_000)],
    ["one long encoded number", `&#${"6".repeat(400_000)}`],
    ["encoded text", `&${"amp;".repeat(100_000)}`],
  ])("are looked for quickly in a long text of %s", (_, long) => {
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
