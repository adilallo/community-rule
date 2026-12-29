import { describe, expect, it } from "vitest";
import type { CreateFlowState } from "../../app/(app)/create/types";
import {
  answersVersion,
  createFlowStateHasAnswers,
} from "../../lib/create/finishedAnswers";
import { createFlowStateSchema } from "../../lib/server/validation/createFlowSchemas";

const answers: CreateFlowState = {
  title: " Juniper Street Food Share ",
  communityContext: "We share meals.",
  communityLocation: "Boulder",
  communityAvatarUrl: "/api/uploads/0b8f0e0c-4a53-4c55-9d0a-0d5f0c7f5a10",
  selectedOrganizationTypeIds: ["1"],
  setupTraits: { network: true, employer: false },
  selectedCoreValueIds: ["solidarity", "care"],
  coreValueDetailsByChipId: {
    solidarity: { meaning: "Together", signals: "We show up" },
  },
  selectedCommunicationMethodIds: ["signal"],
  stakeholderEmails: ["Rosa@Example.org", "dev@example.org"],
};

describe("answersVersion", () => {
  const version = answersVersion(answers);

  it("stays the same after a trip through the database", () => {
    const saved = createFlowStateSchema.parse(answers) as CreateFlowState;
    const { title, ...rest } = JSON.parse(JSON.stringify(saved));
    expect(answersVersion({ ...rest, title })).toBe(version);
  });

  it("ignores what the page writes on its own, and empty answers", () => {
    expect(
      answersVersion({
        ...answers,
        currentStep: "confirm-stakeholders",
        previewSurfaceColor: "hsl(12, 50%, 80%)",
        serverDraftRevision: "2026-01-02T00:00:00.000Z",
        lastFinish: "v1",
        inviteAttempt: { emails: ["dev@example.org"], newRule: true },
        failedInviteEmails: ["dev@example.org"],
        howToSuggestChanges: "Email Maya",
        summary: "",
        selectedScaleIds: [],
      }),
    ).toBe(version);
  });

  it("does not depend on the place picked for the same text", () => {
    const communityPlace = {
      id: 5574991,
      label: "Boulder",
      name: "Boulder",
      county: "Boulder County",
      state: "Colorado",
      country: "United States",
    };
    expect(answersVersion({ ...answers, communityPlace })).toBe(version);
    expect(createFlowStateHasAnswers({ communityPlace })).toBe(false);
  });

  it.each<[string, Partial<CreateFlowState>]>([
    ["a word", { communityContext: "We share meals and tools." }],
    ["a picture", { communityAvatarUrl: "/api/uploads/other" }],
    ["an address", { stakeholderEmails: ["rosa@example.org"] }],
    ["the message in the invitations", { inviteMessage: "We meet Sunday." }],
    ["the order", { selectedCoreValueIds: ["care", "solidarity"] }],
    ["an answer taken away", { communityLocation: undefined }],
  ])("changes with %s", (_name, change) => {
    expect(answersVersion({ ...answers, ...change })).not.toBe(version);
  });
});

describe("createFlowStateHasAnswers", () => {
  it.each<[string, CreateFlowState]>([
    ["an empty draft", {}],
    ["blank text and empty lists", { title: "  ", selectedCoreValueIds: [] }],
    [
      "what the page wrote on its own",
      {
        currentStep: "community-size",
        previewSurfaceColor: "#abcdef",
        templateReviewEntryFromCreateFlow: true,
        serverDraftRevision: "2026-12-01T00:00:00.000Z",
        howToSuggestChanges: "Email Maya",
      },
    ],
    [
      "chips nobody picked",
      {
        communityStructureChipSnapshots: {
          organizationTypes: [
            { id: "a", label: "A", state: "unselected" },
          ],
        },
        coreValuesChipsSnapshot: [
          { id: "b", label: "B", state: "unselected" },
        ],
      },
    ],
  ])("is false for %s", (_name, state) => {
    expect(createFlowStateHasAnswers(state)).toBe(false);
  });

  it.each<[string, CreateFlowState]>([
    ["a name", { title: "Oak Court" }],
    ["a message on its own", { inviteMessage: "We meet Sunday." }],
    ["a logo that is not uploaded yet", { communityAvatarFileName: "a.png" }],
    [
      "a picked chip",
      {
        coreValuesChipsSnapshot: [{ id: "b", label: "B", state: "selected" }],
      },
    ],
    ["an agreement", { selectedCommunicationMethodIds: ["signal"] }],
  ])("is true for %s", (_name, state) => {
    expect(createFlowStateHasAnswers(state)).toBe(true);
  });
});
