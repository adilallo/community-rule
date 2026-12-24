import type { CreateFlowState } from "../../app/(app)/create/types";
import type { MethodFacetApiSectionId } from "../../lib/create/customRuleFacets";

/** Cards an invented community wrote itself. Their ids are in no deck. */
export const RADIO_NET_CARD = "6f1b7a52-0a5e-4f0e-9d0b-3d1c5b7f2a10";
export const NAMED_ONLY_CARD = "0c9d3e4b-7f7a-4a53-8a77-51e6c2d9b8f4";
export const HARVEST_CARD = "b2a7c1de-94f3-4c36-a1c8-7e0f6d5b4a32";

/**
 * A draft saved with every kind of card: library cards untouched, blank, partly
 * written and rewritten, and the community's own with each kind of added part.
 * Each list is saved newest pick first, as the decks save it, so none of them
 * is in deck order. {@link savedCardsInDeckOrder} is the order to show.
 */
export const savedCardsState: CreateFlowState = {
  title: "Tern Street Tool Library",
  summary: "We lend tools to our neighbors.",
  communityContext: "We lend tools to our neighbors.",
  selectedCommunicationMethodIds: [
    RADIO_NET_CARD,
    "in-person-meetings",
    "how-we-run-meetings",
    "signal",
  ],
  communicationMethodDetailsById: {
    [RADIO_NET_CARD]: {
      corePrinciple: "",
      logisticsAdmin: "",
      codeOfConduct: "",
    },
    "how-we-run-meetings": {
      corePrinciple: "",
      logisticsAdmin: "We meet on the first Sunday.\n\nSomeone new chairs each time.",
      codeOfConduct: "",
    },
    signal: {
      corePrinciple: "One group chat for everyone who lends.",
      logisticsAdmin: "Two members add people on Mondays.",
      codeOfConduct: "No photos of borrowers.",
    },
  },
  selectedMembershipMethodIds: [NAMED_ONLY_CARD, "orientation", "open-admission"],
  membershipMethodDetailsById: {
    orientation: {
      eligibility: "",
      joiningProcess: "A lender shows each new member the tool wall.",
      expectations: "",
    },
  },
  selectedDecisionApproachIds: [
    HARVEST_CARD,
    "consensus-decision-making",
    "lazy-consensus",
  ],
  decisionApproachDetailsById: {
    [HARVEST_CARD]: {
      corePrinciple: "",
      applicableScope: [],
      selectedApplicableScope: [],
      stepByStepInstructions: "",
      objectionsDeadlocks: "",
    },
    "consensus-decision-making": {
      corePrinciple: "We talk until nobody is left behind.",
      applicableScope: ["Money", "Our shed"],
      selectedApplicableScope: ["Our shed"],
      stepByStepInstructions: "",
      consensusLevel: 80,
      objectionsDeadlocks: "",
    },
  },
  selectedConflictManagementIds: ["mediation", "conflict-ladder"],
  conflictManagementDetailsById: {
    mediation: {
      corePrinciple: "",
      applicableScope: ["Arguments about late tools"],
      selectedApplicableScope: [],
      processProtocol: "Two people who are not part of it sit down with both.",
      restorationFallbacks: "",
    },
  },
  customMethodCardMetaById: {
    [RADIO_NET_CARD]: {
      label: "Tuesday radio net",
      supportText: "We check in by radio when the power is out.",
    },
    [NAMED_ONLY_CARD]: { label: "Friends of the library", supportText: "" },
    [HARVEST_CARD]: {
      label: "Harvest vote",
      supportText: "We vote with beans in a jar.",
    },
  },
  customMethodCardFieldBlocksById: {
    [RADIO_NET_CARD]: [
      {
        kind: "text",
        id: "radio-how",
        blockTitle: "How it works",
        placeholderText: "Channel 5 at 7 pm.\n\nThe caller keeps a list.",
      },
      {
        kind: "badges",
        id: "radio-who",
        blockTitle: "Who calls",
        options: ["Shed keepers", "Drivers"],
      },
      {
        kind: "upload",
        id: "radio-map",
        blockTitle: "Map",
        fileName: "relay-map.pdf",
        assetUrl: "/api/uploads/4d0c1a9e-1111-4222-8333-944445555666",
      },
      {
        kind: "proportion",
        id: "radio-share",
        blockTitle: "How many answer",
        defaultPercent: 60,
      },
      { kind: "text", id: "radio-blank", blockTitle: "Notes", placeholderText: "" },
    ],
    [HARVEST_CARD]: [
      {
        kind: "text",
        id: "harvest-how",
        blockTitle: "How it works",
        placeholderText: "One bean each.",
      },
    ],
    signal: [
      {
        kind: "text",
        id: "signal-extra",
        blockTitle: "When a phone is lost",
        placeholderText: "Tell a shed keeper the same day.",
      },
    ],
  },
};

export const savedCardsInDeckOrder: Record<MethodFacetApiSectionId, string[]> = {
  communication: [
    "signal",
    "how-we-run-meetings",
    "in-person-meetings",
    RADIO_NET_CARD,
  ],
  membership: ["open-admission", "orientation", NAMED_ONLY_CARD],
  decisionApproaches: [
    "lazy-consensus",
    "consensus-decision-making",
    HARVEST_CARD,
  ],
  conflictManagement: ["conflict-ladder", "mediation"],
};
