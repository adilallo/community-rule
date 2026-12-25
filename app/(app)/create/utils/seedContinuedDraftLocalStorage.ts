import type { CreateFlowState } from "../types";
import { forgetFlushedCommunityAvatarUrl } from "../../../../lib/create/flushPendingCommunityAvatar";
import { clearPendingCommunityAvatarFile } from "../../../../lib/create/pendingCommunityAvatarUpload";
import {
  CREATE_FLOW_DRAFT_SEEDED_EVENT,
  clearTransferPendingFlag,
  writeAnonymousCreateFlowState,
} from "./anonymousDraftStorage";
import { clearAccountDraftUnread } from "./unreadAccountDraft";
import { writeCoreValueDetailsToLocalStorage } from "./coreValueDetailsLocalStorage";

/**
 * Write the account draft the caller just read into the browser before
 * opening the wizard so the create flow can mount it immediately, including
 * when backend sync is off and hydration will not refetch.
 */
export function seedContinuedDraftLocalStorage(state: CreateFlowState): void {
  writeAnonymousCreateFlowState(state, { force: true });
  writeCoreValueDetailsToLocalStorage(state.coreValueDetailsByChipId);
  clearTransferPendingFlag();
  clearAccountDraftUnread();
  // In this order, so a logo picked for the new draft is not taken out.
  void clearPendingCommunityAvatarFile();
  forgetFlushedCommunityAvatarUrl();
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(CREATE_FLOW_DRAFT_SEEDED_EVENT));
}
