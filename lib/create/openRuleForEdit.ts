import { fetchAuthSession, loadPublishedRuleDetail } from "./api";
import {
  storedRuleFromDetail,
  type StoredLastPublishedRule,
} from "./lastPublishedRule";

/**
 * `closed`: the server says this person cannot save to the Rule. It was
 * deleted, or it belongs to someone else; on purpose the server does not say
 * which. `loggedOut`: it may be theirs once they are logged in. `failed`:
 * nobody knows, so nothing may be thrown away.
 */
export type OpenRuleForEditResult =
  | { outcome: "open"; rule: StoredLastPublishedRule }
  | { outcome: "closed" | "loggedOut" | "failed" };

/** Loads a finished Rule for its owner, or says why it cannot be edited. */
export async function openRuleForEdit(
  id: string,
): Promise<OpenRuleForEditResult> {
  const ask = async (): Promise<StoredLastPublishedRule | "refused" | null> => {
    const loaded = await loadPublishedRuleDetail(id);
    if (loaded.ok === false) {
      return loaded.reason === "notFound" ? "refused" : null;
    }
    if (!loaded.detail.viewerIsOwner) return "refused";
    return storedRuleFromDetail(loaded.detail.rule);
  };

  let answer = await ask();
  if (answer === "refused") {
    const session = await fetchAuthSession();
    if (session.failed) return { outcome: "failed" };
    if (!session.user) return { outcome: "loggedOut" };
    // They may have logged in between the two requests.
    answer = await ask();
  }
  if (answer === null) return { outcome: "failed" };
  if (answer === "refused") return { outcome: "closed" };
  return { outcome: "open", rule: answer };
}
