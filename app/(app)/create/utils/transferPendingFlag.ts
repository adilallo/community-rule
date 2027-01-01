import { draftStorage } from "../../../../lib/create/draftAccount";

/**
 * Set when the user submits magic link from “Save your progress?” so after verify we PUT to server.
 * Holds the random id of that request, never the address or the link's token.
 * Browsers from before the id hold "1", which matches no link.
 * Cleared after successful transfer or abandon, and whenever another draft
 * replaces the one the link was asked for.
 */
export const CREATE_FLOW_TRANSFER_PENDING_KEY =
  "create-flow-transfer-pending" as const;

/** The login link that sends the invitations once it is opened, and the answers it was asked for. */
export const CREATE_FLOW_INVITES_PENDING_KEY =
  "create-flow-invites-pending" as const;

export function setTransferPendingFlag(saveId: string): void {
  if (typeof window === "undefined") return;
  try {
    draftStorage.setItem(CREATE_FLOW_TRANSFER_PENDING_KEY, saveId);
  } catch {
    // ignore
  }
}

export function hasTransferPendingFlag(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return Boolean(draftStorage.getItem(CREATE_FLOW_TRANSFER_PENDING_KEY));
  } catch {
    return false;
  }
}

/** True only for the link this browser asked for last. */
export function isPendingTransfer(saveId: string | null): boolean {
  // "1" is what browsers from before the id hold, and it names no request.
  if (typeof window === "undefined" || !saveId || saveId === "1") return false;
  try {
    return draftStorage.getItem(CREATE_FLOW_TRANSFER_PENDING_KEY) === saveId;
  } catch {
    return false;
  }
}

/** Drop the transfer flag without touching the stored draft. */
export function clearTransferPendingFlag(): void {
  if (typeof window === "undefined") return;
  try {
    draftStorage.removeItem(CREATE_FLOW_TRANSFER_PENDING_KEY);
    draftStorage.removeItem(CREATE_FLOW_INVITES_PENDING_KEY);
  } catch {
    // ignore
  }
}
