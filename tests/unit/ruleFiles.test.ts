import { describe, expect, it } from "vitest";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
import { missingFilesMessage } from "../../lib/create/missingFilesMessage";
import { ruleFiles } from "../../lib/create/ruleFiles";

const PICTURE = "/api/uploads/11111111-1111-4111-8111-111111111111";
const FORM = "/api/uploads/22222222-2222-4222-8222-222222222222";

const upload = (id: string, fileName: string, assetUrl: string) => ({
  id,
  kind: "upload" as const,
  blockTitle: "File",
  fileName,
  assetUrl,
});

/** A picture in a value, a form in an agreement and one more in neither. */
function builtDocument() {
  const state: CreateFlowState = {
    title: "Juniper Street Food Share",
    communityContext: `We keep our form at ${FORM}.`,
    communityAvatarUrl: "/api/uploads/33333333-3333-4333-8333-333333333333",
    selectedCoreValueIds: ["care"],
    coreValuesChipsSnapshot: [{ id: "care", label: "Care", state: "selected" }],
    selectedMembershipMethodIds: ["own-card"],
    customMethodCardMetaById: {
      "own-card": { label: "Shared shelf", supportText: "" },
    },
    customMethodCardFieldBlocksById: {
      care: [upload("a", "shelf.png", PICTURE)],
      "own-card": [upload("b", "form.pdf", ` ${FORM} `)],
      "left-out": [upload("c", "old.pdf", "/api/uploads/old")],
    },
  };
  const built = buildPublishPayload(state);
  if (built.ok === false) throw new Error(built.error);
  return built.document;
}

describe("the files of a Rule", () => {
  it("finds each one with its value or agreement, and nothing typed", () => {
    const files = ruleFiles(builtDocument());
    expect(files).toContainEqual({ address: PICTURE, cardTitle: "Care" });
    expect(files).toContainEqual({ address: FORM, cardTitle: "Shared shelf" });
    expect(new Set(files.map(({ address }) => address))).toEqual(
      new Set([PICTURE, FORM]),
    );
  });

  it.each([
    [null],
    ["text"],
    [{}],
    [{ sections: [null, {}, { entries: [null, { blocks: "none" }] }] }],
    [{ customMethodCardFieldBlocksById: { care: [null, { assetUrl: 4 }] } }],
  ])("finds none in %j", (document) => {
    expect(ruleFiles(document)).toEqual([]);
  });

  it("names every value and agreement with a missing one", () => {
    const document = builtDocument();
    expect(missingFilesMessage(document, [FORM])).toBe(
      "A file in Shared shelf is no longer here. Add it again.",
    );
    expect(missingFilesMessage(document, [FORM, PICTURE])).toBe(
      "Files in Care and Shared shelf are no longer here. Add them again.",
    );
    expect(missingFilesMessage({}, [FORM])).toBe(
      "This file is no longer here. Add it again.",
    );
  });
});
