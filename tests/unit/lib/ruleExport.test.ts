import matter from "gray-matter";
import { describe, it, expect } from "vitest";
import {
  buildPrintableRuleHtmlDocument,
  buildStoredRulePdfBlob,
  exportFilenameBase,
  exportStoredRuleAsMarkdown,
} from "../../../lib/create/ruleExport";
import { storedRuleToExportSource } from "../../../lib/create/lastPublishedRule";
import {
  RULE_MD_FILENAME,
  exportPdfFilename,
} from "../../../lib/create/ruleExportModel";
import exportCopy from "../../../messages/en/create/export.json";

async function readBlobAsArrayBuffer(blob: Blob): Promise<ArrayBuffer> {
  if (typeof blob.arrayBuffer === "function") {
    return blob.arrayBuffer();
  }
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const r = new FileReader();
    r.onload = (): void => resolve(r.result as ArrayBuffer);
    r.onerror = (): void => reject(new Error("FileReader failed"));
    r.readAsArrayBuffer(blob);
  });
}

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

  it("RULE.md has front matter, takeaway, no Shared terms and no member names", () => {
    const md = exportStoredRuleAsMarkdown(source, origin);
    expect(md).toContain('title: "Garden Norms"');
    expect(md).toContain('summary: "We share tools."');
    expect(md).toContain("finished: 2026-11-08");
    expect(md).toContain("# Garden Norms");
    expect(md).toContain("## Values");
    expect(md).toContain("### Solidarity");
    expect(md).not.toContain("## Shared terms");
    expect(md).toContain(exportCopy.takeaway);
    expect(md).toContain("https://communityrule.info/#ask-organizer");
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
    expect(html).toContain(exportCopy.takeaway);
    expect(html).toContain("https://communityrule.info/#ask-organizer");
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

  it("buildStoredRulePdfBlob produces application/pdf with takeaway and no names", async () => {
    const blob = buildStoredRulePdfBlob(source, origin);
    expect(blob.type).toBe("application/pdf");
    expect(blob.size).toBeGreaterThan(500);
    const buf = new Uint8Array(await readBlobAsArrayBuffer(blob));
    expect(String.fromCharCode(...buf.subarray(0, 5))).toBe("%PDF-");
    const raw = new TextDecoder("latin1").decode(buf);
    expect(raw).toContain("Garden Norms");
    expect(raw).toContain("Has your Rule changed how your community works?");
    expect(raw).not.toContain("Maya Chen");
    expect(raw).not.toContain("maya@example.com");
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
    expect(md).toContain("Agreed 25 April 2027");
    expect(md).toContain("agreedHow:");
    expect(md).toContain("Show of hands at the April meeting.");
    expect(md).toContain("## Agreement");
    const html = buildPrintableRuleHtmlDocument(agreed, origin);
    expect(html).toContain("Agreed 25 April 2027");
    expect(html).toContain("Show of hands at the April meeting.");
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
