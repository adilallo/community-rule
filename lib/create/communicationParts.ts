import jobsFile from "../../data/create/customRule/_jobs.json";

/** Parts the communication deck paints on cards and the Parts covered row. */
export const COMMUNICATION_PART_IDS = [
  "chat",
  "meetings",
  "records",
  "keys",
] as const;
export type CommunicationPartId = (typeof COMMUNICATION_PART_IDS)[number];

export type CommunicationPartsCopy = {
  coveredLabel: string;
  chat: string;
  meetings: string;
  records: string;
  keys: string;
  chatAndMeetings: string;
};

type CommunicationJobsFile = {
  decks?: {
    communication?: {
      cards?: Record<string, { job?: string }>;
    };
  };
};

function communicationCards(): Record<string, { job?: string }> {
  return (
    (jobsFile as CommunicationJobsFile).decks?.communication?.cards ?? {}
  );
}

/** Jobs that mark Chat, Meetings, Records, or Keys on a communication card. */
export function communicationPartsForJob(
  job: string | null | undefined,
): CommunicationPartId[] {
  switch (job) {
    case "chat":
    case "reach-everyone":
    case "public":
      return ["chat"];
    case "meetings":
      return ["meetings"];
    case "people":
    case "records":
      return ["records"];
    case "conduct":
      return ["chat", "meetings"];
    case "access":
      return ["keys"];
    default:
      return [];
  }
}

export function communicationJobForCard(cardId: string): string | null {
  const job = communicationCards()[cardId]?.job;
  return typeof job === "string" && job.length > 0 ? job : null;
}

export function communicationPartsForCard(
  cardId: string,
): CommunicationPartId[] {
  return communicationPartsForJob(communicationJobForCard(cardId));
}

export function communicationPartLabel(
  parts: readonly CommunicationPartId[],
  copy: CommunicationPartsCopy,
): string {
  if (parts.length === 0) return "";
  if (
    parts.length === 2 &&
    parts.includes("chat") &&
    parts.includes("meetings")
  ) {
    return copy.chatAndMeetings;
  }
  if (parts.length === 1) {
    const part = parts[0];
    return part ? copy[part] : "";
  }
  return parts.map((part) => copy[part]).join(" and ");
}

/** Parts marked by the currently picked communication cards, in display order. */
export function communicationPartsCoveredByCards(
  cardIds: readonly string[],
): CommunicationPartId[] {
  const covered = new Set<CommunicationPartId>();
  for (const id of cardIds) {
    for (const part of communicationPartsForCard(id)) {
      covered.add(part);
    }
  }
  return COMMUNICATION_PART_IDS.filter((part) => covered.has(part));
}
