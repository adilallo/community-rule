import { readLogoDraft } from "../../../../lib/create/logoDraft";

const GUEST_FINISH_KEY = "create-flow-guest-finish";

type GuestFinish = { draft: string; id: string };

/** Set while the browser stores nothing, so a second press still counts as one. */
let unstored: GuestFinish | null = null;

function readFinish(): GuestFinish | null {
  try {
    const parsed: unknown = JSON.parse(
      window.localStorage.getItem(GUEST_FINISH_KEY) ?? "null",
    );
    const finish = parsed as Partial<GuestFinish> | null;
    return typeof finish?.draft === "string" && typeof finish.id === "string"
      ? { draft: finish.draft, id: finish.id }
      : unstored;
  } catch {
    return unstored;
  }
}

/** 256 bits: whoever knows an id can replace the Rule it saved. */
function newFinishId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

/**
 * The same id for every Finish of one draft. With it the server finds the Rule
 * an earlier press saved, when the answer to that press never arrived.
 * Another draft gets another id, or it would replace that Rule. It is a secret:
 * send it only in the body of Finish, never in an address, a log or a draft.
 */
export function guestFinishId(): string {
  const draft = readLogoDraft();
  const last = readFinish();
  if (last?.draft === draft) return last.id;
  const next = { draft, id: newFinishId() };
  try {
    window.localStorage.setItem(GUEST_FINISH_KEY, JSON.stringify(next));
    unstored = null;
  } catch {
    unstored = next;
  }
  return next.id;
}
