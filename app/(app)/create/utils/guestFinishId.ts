import { readLogoDraft } from "../../../../lib/create/logoDraft";

const GUEST_FINISH_KEY = "create-flow-guest-finish";

type GuestFinish = { draft: string; id: string; pressedAt: number };

/** Set while the browser stores nothing, so a second press still counts as one. */
let unstored: GuestFinish | null = null;

function readStored(): GuestFinish | null {
  try {
    const finish = JSON.parse(
      window.localStorage.getItem(GUEST_FINISH_KEY) ?? "null",
    ) as Partial<GuestFinish> | null;
    return typeof finish?.draft === "string" &&
      typeof finish.id === "string" &&
      Number.isSafeInteger(finish.pressedAt)
      ? { draft: finish.draft, id: finish.id, pressedAt: finish.pressedAt }
      : null;
  } catch {
    return null;
  }
}

/** Full storage still reads, but what it holds stays behind at an older press. */
function lastFinish(draft: string): GuestFinish | undefined {
  return [readStored(), unstored]
    .filter((finish) => finish?.draft === draft)
    .sort((a, b) => b.pressedAt - a.pressedAt)[0];
}

/** 256 bits: whoever knows an id can replace the Rule it saved. */
function newFinishId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

/**
 * Call once for each Finish, when its answers are read. The id is the same for
 * every Finish of one draft. With it the server finds the Rule an earlier press
 * saved, when the answer to that press never arrived. The time is later than
 * that of every press before, so one that arrives late cannot replace newer
 * answers.
 * Another draft gets another id, or it would replace that Rule. The id is a
 * secret: send it only in the body of Finish, never in an address, a log or a
 * draft.
 */
export function pressGuestFinish(): {
  finishId: string;
  finishPressedAt: number;
} {
  const draft = readLogoDraft();
  const last = lastFinish(draft);
  const next = {
    draft,
    id: last?.id ?? newFinishId(),
    // One tab cannot see a press another could not store, but the time sets
    // them apart. Going on from the last press covers a clock that went back.
    // Known limit: a press with a clock far ahead that could not be stored
    // keeps later presses in other tabs from replacing its answers.
    pressedAt: Math.max(Date.now(), (last?.pressedAt ?? 0) + 1),
  };
  try {
    window.localStorage.setItem(GUEST_FINISH_KEY, JSON.stringify(next));
    unstored = null;
  } catch {
    unstored = next;
  }
  return { finishId: next.id, finishPressedAt: next.pressedAt };
}
