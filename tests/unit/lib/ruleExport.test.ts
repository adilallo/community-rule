import { communityMark } from "../../../lib/create/communityMark";
import matter from "gray-matter";
import { describe, it, expect } from "vitest";
import {
  buildPrintableRuleHtmlDocument,
  buildStoredRulePdfBytes,
  exportFilenameBase,
  exportStoredRuleAsMarkdown,
} from "../../../lib/create/ruleExport";
import { storedRuleToExportSource } from "../../../lib/create/lastPublishedRule";
import {
  RULE_MD_FILENAME,
  buildRuleExportDocument,
  exportPdfFilename,
  exportZineFilename,
} from "../../../lib/create/ruleExportModel";
import { readPdfFont } from "../../../lib/server/pdfFonts";
import exportCopy from "../../../messages/en/create/export.json";

const origin = "https://communityrule.info";

const source = {
  id: "id-1",
  title: "Garden Norms",
  summary: "We share tools.",
  document: {
    sections: [
      {
        categoryName: "Values",
        entries: [{ title: "Solidarity", body: "Be kind.\n\nShare tools." }],
      },
    ],
    stakeholders: [{ name: "Maya Chen", email: "maya@example.com" }],
  },
  finishedAt: "2026-11-08T12:00:00.000Z",
};

describe("ruleExport", () => {
  it("exportFilenameBase slugifies title", () => {
    expect(
      exportFilenameBase({
        id: "id-1",
        title: "Mutual Aid Mondays!",
        document: {},
      }),
    ).toBe("mutual-aid-mondays");
  });

  it("exportFilenameBase falls back to id fragment", () => {
    expect(
      exportFilenameBase({
        id: "full-uuid-here",
        title: "   ",
        document: {},
      }),
    ).toBe("rule-full-uui");
  });

  it("PDF filename is {Group} Rule.pdf", () => {
    expect(exportPdfFilename("Garden Norms")).toBe("Garden Norms Rule.pdf");
    expect(RULE_MD_FILENAME).toBe("RULE.md");
  });

  it("PDF filename leaves a space where a character cannot go", () => {
    expect(exportPdfFilename("Eastside Tenants <b>Union</b> & Friends")).toBe(
      "Eastside Tenants b Union b & Friends Rule.pdf",
    );
    expect(exportPdfFilename(" a/b:c\\d\u0007 ")).toBe("a b c d Rule.pdf");
    expect(exportPdfFilename("???")).toBe("Rule Rule.pdf");
    expect(exportZineFilename("Juniper Street Food Share")).toBe(
      "Juniper Street Food Share zine.pdf",
    );
    expect(exportZineFilename("a/b")).toBe("a b zine.pdf");
  });

  it.each([
    'Food: "for all"',
    "- dash first",
    "yes",
    "2026-12-23",
    "* star & anchor",
    "back\\slash # hash",
    "اتحاد المستأجرين 🌱",
  ])("RULE.md front matter gives back %s", (words) => {
    const md = exportStoredRuleAsMarkdown(
      { ...source, title: words, summary: words },
      origin,
    );
    const { data } = matter(md);
    expect(data.title).toBe(words);
    expect(data.summary).toBe(words);
  });

  const typed = {
    ...source,
    document: {
      coreValues: [
        {
          label: "Care",
          meaning: "We look after each other.\n\nWe rest.",
          signals: "Someone burns out.",
        },
      ],
      methodSelections: {
        decisionApproaches: [
          {
            id: "mine",
            label: "Thumbs",
            sections: {
              corePrinciple: "Fast.",
              applicableScope: ["Daily operations", "Project decisions"],
              selectedApplicableScope: [
                "Daily operations",
                "Project decisions",
              ],
              stepByStepInstructions: "One.\nTwo.\n\nThree.",
              objectionsDeadlocks: "",
            },
          },
        ],
      },
    },
  };

  it("RULE.md labels signals, sets commas between scopes and keeps line breaks", () => {
    const md = exportStoredRuleAsMarkdown(typed, origin);
    expect(md).toContain("\nWe look after each other.\n\nWe rest.\n");
    expect(md).toContain("**Signals of violation.** Someone burns out.");
    expect(md).toContain(
      "**Applicable scope.** Daily operations, Project decisions\n",
    );
    expect(md).toContain(
      "**Step-by-step instructions.** One.  \nTwo.\n\nThree.\n",
    );
  });

  it("RULE.md, Print and the PDF hold the sections people added to a value", () => {
    const rule = {
      ...source,
      document: {
        coreValues: [{ ...typed.document.coreValues[0], chipId: "care" }],
        customMethodCardFieldBlocksById: {
          care: [
            {
              kind: "text",
              id: "b1",
              blockTitle: "How we rest",
              placeholderText: "Nobody works two Sundays.\n\nAsk for help.",
            },
            {
              kind: "badges",
              id: "b2",
              blockTitle: "Where this applies",
              options: ["Sunday share", "Members chat"],
            },
            {
              kind: "upload",
              id: "b3",
              blockTitle: "Sign for the gate",
              fileName: "rest-days.pdf",
              assetUrl: "/api/uploads/11111111-1111-4111-8111-111111111111",
            },
            {
              kind: "proportion",
              id: "b4",
              blockTitle: "Days off",
              defaultPercent: 10,
            },
          ],
        },
      },
    };
    expect(buildRuleExportDocument(rule, origin).sections).toEqual([
      {
        title: "Values",
        cards: [
          {
            title: "Care",
            lines: [
              { body: "We look after each other." },
              { body: "We rest." },
              { lead: "Signals of violation.", body: "Someone burns out." },
              { lead: "How we rest.", body: "Nobody works two Sundays." },
              { body: "Ask for help." },
              {
                lead: "Where this applies.",
                body: "Sunday share, Members chat",
              },
              { lead: "Sign for the gate.", body: "rest-days.pdf" },
              { lead: "Days off.", body: "10%" },
            ],
          },
        ],
      },
    ]);
    expect(exportStoredRuleAsMarkdown(rule, origin)).toContain(
      [
        "**Signals of violation.** Someone burns out.",
        "**How we rest.** Nobody works two Sundays.",
        "Ask for help.",
        "**Where this applies.** Sunday share, Members chat",
        "**Sign for the gate.** rest-days.pdf",
        "**Days off.** 10%",
      ].join("\n\n"),
    );
    expect(buildPrintableRuleHtmlDocument(rule, origin)).toContain(
      "rest-days.pdf",
    );
  });

  it("RULE.md, Print and the PDF name an added picture and its file", async () => {
    const assetUrl = "/api/uploads/11111111-1111-4111-8111-111111111111";
    const picture = (blockTitle: string, fileName?: string) => ({
      kind: "upload",
      id: blockTitle,
      blockTitle,
      fileName,
      assetUrl,
    });
    const rule = {
      ...source,
      document: {
        coreValues: [{ chipId: "care", label: "Care" }],
        methodSelections: {
          communication: [{ id: "shed", label: "Shed board", sections: {} }],
        },
        customMethodCardFieldBlocksById: {
          care: [
            picture("Sign for the gate", "gate.jpg"),
            { ...picture("Old map"), assetUrl: `${assetUrl}.png` },
          ],
          shed: [
            picture("Where it hangs", "shed door.png"),
            // The name an unnamed picture gets when its Rule is edited.
            picture("Old photo", "image.png"),
          ],
        },
      },
    };
    expect(
      buildRuleExportDocument(rule, origin).sections.map(({ cards }) => cards),
    ).toEqual([
      [
        {
          title: "Care",
          lines: [
            { lead: "Sign for the gate.", body: "gate.jpg" },
            { lead: "Old map.", body: "" },
          ],
        },
      ],
      [
        {
          title: "Shed board",
          lines: [
            { lead: "Where it hangs.", body: "shed door.png" },
            { lead: "Old photo.", body: "" },
          ],
        },
      ],
    ]);
    const markdown = exportStoredRuleAsMarkdown(rule, origin);
    expect(markdown).toContain(
      "**Sign for the gate.** gate.jpg\n\n**Old map.**\n",
    );
    expect(markdown).toContain(
      "**Where it hangs.** shed door.png\n\n**Old photo.**\n",
    );
    const print = buildPrintableRuleHtmlDocument(rule, origin);
    expect(print).toContain("gate.jpg");
    expect(print).toContain("Old map.");
    for (const made of [markdown, print]) {
      expect(made).not.toContain("image.png");
      expect(made).not.toContain(assetUrl);
    }
    const pdf = await buildStoredRulePdfBytes(rule, origin, readPdfFont);
    expect(Buffer.from(pdf).toString("latin1", 0, 5)).toBe("%PDF-");
  });

  it("RULE.md has front matter, takeaway, no Shared terms and no member names", () => {
    const md = exportStoredRuleAsMarkdown(source, origin);
    expect(md).toContain('title: "Garden Norms"');
    expect(md).toContain('summary: "We share tools."');
    expect(md).toContain("finished: 2026-11-08");
    expect(md).toContain("# Garden Norms");
    expect(md).toContain("## Values");
    expect(md).toContain("### Solidarity");
    expect(md).not.toContain("## Shared terms");
    expect(md).toContain(
      "Has your Rule changed how your community works? [Tell an organizer what changed.](https://communityrule.info/#ask-organizer)",
    );
    expect(md).not.toContain("Maya Chen");
    expect(md).not.toContain("maya@example.com");
    expect(md).not.toContain("whenNoCardCoversIt");
    expect(md).not.toContain("setBy");
  });

  it("print HTML is US Letter, credits CommunityRule, and omits names", () => {
    const html = buildPrintableRuleHtmlDocument(source, origin);
    expect(html).toContain("@page { size: letter;");
    expect(html).toContain("Garden Norms");
    expect(html).toContain(exportCopy.credit);
    expect(html).toContain(
      'Has your Rule changed how your community works? <a href="https://communityrule.info/#ask-organizer">Tell an organizer what changed.</a>',
    );
    expect(html).not.toContain("Shared terms");
    expect(html).not.toContain("Maya Chen");
    expect(html).not.toContain("maya@example.com");
    expect(html).not.toContain("<script>");
  });

  it("buildPrintableRuleHtmlDocument escapes HTML in user content", () => {
    const html = buildPrintableRuleHtmlDocument(
      {
        id: "id-1",
        title: "Title <t>",
        summary: null,
        document: {
          sections: [
            {
              categoryName: "Values <x>",
              entries: [{ title: "Entry", body: "<script>bad()</script>" }],
            },
          ],
        },
      },
      origin,
    );
    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toContain("<script>bad()");
    expect(html).toContain("Values &lt;x&gt;");
  });

  it("prints with the site's fonts, whole cards, and the credit on every page", () => {
    const paged = buildPrintableRuleHtmlDocument(source, origin, true);
    expect(paged).toContain(`${origin}/fonts/pdf/Inter-400.woff`);
    expect(paged).toContain(`${origin}/fonts/pdf/Bricolage-700.woff`);
    // A long agreement runs on to the next page, without a line left alone.
    expect(paged).not.toContain("break-inside");
    expect(paged).toMatch(/h2, h3,[^{]*\{ break-after: avoid/);
    expect(paged).toMatch(
      /p \{[^}]*font-size: 14px;[^}]*max-width: 490px; orphans: 2; widows: 2/,
    );
    expect(paged).toContain("margin: 12.7mm 16.9mm 64px");
    expect(paged).toMatch(/@bottom-left \{ content: "Written with CommunityRule/);
    expect(paged).toContain("content: counter(page)");
    expect(paged).not.toContain('class="footer"');
    // A browser with no text in its page margins shows the credit once instead.
    const plain = buildPrintableRuleHtmlDocument(source, origin);
    expect(plain).toContain(
      '<div class="footer">Written with CommunityRule. communityrule.info</div>',
    );
  });

  it("prints the community's mark, and only until its logo loads", () => {
    const { shape } = communityMark("Garden Norms");
    const plain = buildPrintableRuleHtmlDocument(
      { ...source, document: {} },
      origin,
    );
    expect(plain).toContain(`<path d="${shape}"/>`);
    expect(plain).toMatch(/<text [^>]*>G<\/text>/);
    expect(plain).not.toContain("<img");

    const logo = buildPrintableRuleHtmlDocument(
      { ...source, document: { communityAvatarUrl: "/api/uploads/a" } },
      origin,
    );
    expect(logo).toMatch(
      /<img class="photo" src="\/api\/uploads\/a"[^>]*onerror="this.remove\(\)" \/><svg class="mark"/,
    );
    expect(logo).toContain(".photo + .mark { display: none; }");
  });

  it("writes a PDF with the Rule's name as its title and no people's names", async () => {
    const bytes = await buildStoredRulePdfBytes(source, origin, readPdfFont);
    const raw = Buffer.from(bytes).toString("latin1");
    expect(raw.slice(0, 5)).toBe("%PDF-");
    expect(raw).toMatch(/obj\n\(Garden Norms\)/);
    // The PDF encodes its text by glyph, so read the model it is drawn from.
    const model = JSON.stringify(buildRuleExportDocument(source, origin));
    expect(model).toContain("Has your Rule changed how your community works?");
    expect(model).not.toContain("Maya Chen");
    expect(model).not.toContain("maya@example.com");
  });

  it("exports an empty document without throwing", () => {
    const md = exportStoredRuleAsMarkdown(
      { id: "id-1", title: "T", document: {} },
      origin,
    );
    expect(md).toContain("# T");
    expect(md).not.toContain("## Shared terms");
  });

  it("carries agreement state, date, and how-line in RULE.md and print HTML", () => {
    const agreed = {
      ...source,
      agreementRecorded: true,
      agreementDate: "25 April 2027",
      agreementHow: "Show of hands at the April meeting.",
    };
    const md = exportStoredRuleAsMarkdown(agreed, origin);
    const line = "Agreed 25 April 2027. Show of hands at the April meeting.";
    expect(md).toContain('agreement: "Agreed 25 April 2027"');
    expect(md).toContain('agreedHow: "Show of hands at the April meeting."');
    expect(md).toContain(`\n\n${source.summary}\n\n${line}\n\n## `);
    expect(md).not.toContain("## Agreement");
    const html = buildPrintableRuleHtmlDocument(agreed, origin);
    expect(html).toContain(
      `${source.summary}</p><p class="agreement">${line}</p></div></header><section>`,
    );
    expect(html).not.toContain("<h2>Agreement</h2>");
  });

  it("puts the agreement under the name of a Rule with no description", () => {
    const bare = { ...source, summary: null, agreementRecorded: false };
    expect(exportStoredRuleAsMarkdown(bare, origin)).toContain(
      `# ${source.title}\n\nNot yet agreed\n\n## `,
    );
    expect(buildPrintableRuleHtmlDocument(bare, origin)).toContain(
      `${source.title}</h1><p class="agreement">Not yet agreed</p></div></header>`,
    );
  });

  it.each([
    ["one that ends itself", "By vote.", "Agreed 25 April. By vote."],
    ["one that does not", "By vote", "Agreed 25 April. By vote"],
    [
      "lines of their own",
      "By vote.\r\n\r\n  Nobody was against.",
      "Agreed 25 April. By vote.\nNobody was against.",
    ],
    [
      "words from right to left",
      "הצבענו ב-Signal.\nBy vote",
      "Agreed 25 April. \u2068הצבענו ב-Signal.\u2069\nBy vote",
    ],
  ])("runs the date and how into one paragraph: %s", (_, how, paragraph) => {
    const agreed = {
      ...source,
      agreementRecorded: true,
      agreementDate: "25 April",
      agreementHow: how,
    };
    expect(buildPrintableRuleHtmlDocument(agreed, origin)).toContain(
      `<p class="agreement">${paragraph}</p>`,
    );
    expect(exportStoredRuleAsMarkdown(agreed, origin)).toContain(
      `\n\n${paragraph.replace("\n", "  \n")}\n\n`,
    );
  });

  it("writes one full stop after a date that has its own", () => {
    const agreed = {
      ...source,
      agreementRecorded: true,
      agreementDate: "In spring.",
      agreementHow: "By vote",
    };
    expect(buildPrintableRuleHtmlDocument(agreed, origin)).toContain(
      ">Agreed In spring. By vote</p>",
    );
  });

  it.each([
    ["25 April 2027", "Agreed 25 April 2027. Changed since then."],
    [null, "Agreed. Changed since then."],
  ])("says the Rule changed after the agreement of %s", (date, words) => {
    const changed = {
      ...source,
      agreementRecorded: true,
      agreementDate: date,
      agreementHow: "By vote",
      agreementChanged: true,
    };
    const md = exportStoredRuleAsMarkdown(changed, origin);
    expect(md).toContain(`agreement: "${words}"`);
    expect(md).toContain(`\n\n${words} By vote\n\n`);
    expect(buildPrintableRuleHtmlDocument(changed, origin)).toContain(
      `<p class="agreement">${words} By vote</p>`,
    );
  });

  it("exports not-yet-agreed when recorded is false and fields are empty", () => {
    const md = exportStoredRuleAsMarkdown(
      {
        ...source,
        agreementRecorded: false,
        agreementDate: null,
        agreementHow: null,
      },
      origin,
    );
    expect(md).toContain("Not yet agreed");
  });

  it("exports not-yet-agreed from a stored snapshot that omitted agreement", () => {
    const md = exportStoredRuleAsMarkdown(
      storedRuleToExportSource({
        id: source.id,
        title: source.title,
        summary: source.summary,
        document: source.document,
        finishedAt: source.finishedAt,
      }),
      origin,
    );
    expect(md).toContain("Not yet agreed");
  });
});
