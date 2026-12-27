import { readLogoDraft } from "../../../../lib/create/logoDraft";

const GUEST_FINISH_KEY = "create-flow-guest-finish";

type GuestFinish = { draft: string; id: string; press: number };

/** Set while the browser stores nothing, so a second press still counts as one. */
let unstored: GuestFinish | null = null;

function readStored(): GuestFinish | null {
  try {
    const finish = JSON.parse(
      window.localStorage.getItem(GUEST_FINISH_KEY) ?? "null",
    ) as Partial<GuestFinish> | null;
    return typeof finish?.draft === "string" &&
      typeof finish.id === "string" &&
      Number.isSafeInteger(finish.press)
      ? { draft: finish.draft, id: finish.id, press: finish.press }
      : null;
  } catch {
    return null;
  }
}

/** Full storage still reads, but what it holds stays behind at an older press. */
function lastFinish(draft: string): GuestFinish | undefined {
  return [readStored(), unstored]
    .filter((finish) => finish?.draft === draft)
    .sort((a, b) => b.press - a.press)[0];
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
 * saved, when the answer to that press never arrived. The number rises, in all
 * tabs together, so a press that arrives late cannot replace newer answers.
 * Another draft gets another id, or it would replace that Rule. The id is a
 * secret: send it only in the body of Finish, never in an address, a log or a
 * draft.
 */
export function pressGuestFinish(): { finishId: string; finishPress: number } {
  const draft = readLogoDraft();
  const last = lastFinish(draft);
  const next = {
    draft,
    id: last?.id ?? newFinishId(),
    press: (last?.press ?? 0) + 1,
  };
  try {
    window.localStorage.setItem(GUEST_FINISH_KEY, JSON.stringify(next));
    unstored = null;
  } catch {
    unstored = next;
  }
  return { finishId: next.id, finishPress: next.press };
}
