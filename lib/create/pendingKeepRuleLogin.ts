import {
  readPageSession,
  removePageSession,
  writePageSession,
} from "./pageSession";

/**
 * Guest publish → `/create/completed` keep-this-rule login. Stored in
 * sessionStorage so the prompt survives create-layout remounts and is not
 * tied to the Publish click (that click would otherwise dismiss the overlay).
 */
export const CREATE_FLOW_PENDING_KEEP_RULE_LOGIN_KEY =
  "createFlow.pendingKeepRuleLogin";

export function writePendingKeepRuleLogin(): void {
  writePageSession(CREATE_FLOW_PENDING_KEEP_RULE_LOGIN_KEY, "1");
}

export function hasPendingKeepRuleLogin(): boolean {
  return readPageSession(CREATE_FLOW_PENDING_KEEP_RULE_LOGIN_KEY) === "1";
}

export function clearPendingKeepRuleLogin(): void {
  removePageSession(CREATE_FLOW_PENDING_KEEP_RULE_LOGIN_KEY);
}
