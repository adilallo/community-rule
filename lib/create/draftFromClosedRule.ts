import type { CreateFlowState } from "../../app/(app)/create/types";

const UPLOAD_PATH = /^\/api\/uploads\/[0-9a-f-]{36}$/i;
const UPLOAD_PATHS_IN_TEXT = /\/api\/uploads\/[0-9a-f-]{36}/gi;

/** Only a clear 404 counts: a file nobody could look up may still be there. */
export async function isFileGone(path: string): Promise<boolean> {
  try {
    const res = await fetch(path, {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });
    void res.body?.cancel();
    return res.status === 404;
  } catch {
    return false;
  }
}

/**
 * The files of a deleted Rule go with it. Finds those a draft still names.
 *
 * @param ruleDocument The Rule, when it can still be read. Its files open now,
 * but they stay tied to it and close with it, so they count as lost too.
 * @returns the addresses a new Rule cannot keep.
 */
export async function findLostFiles(
  state: CreateFlowState,
  ruleDocument?: unknown,
): Promise<ReadonlySet<string>> {
  const filesOfRule = new Set(
    (
      JSON.stringify(ruleDocument ?? null).match(UPLOAD_PATHS_IN_TEXT) ?? []
    ).map((path) => path.toLowerCase()),
  );
  const paths = new Set<string>();
  const add = (path: string | undefined) => {
    if (path && UPLOAD_PATH.test(path.trim())) paths.add(path);
  };
  add(state.communityAvatarUrl);
  for (const blocks of Object.values(
    state.customMethodCardFieldBlocksById ?? {},
  )) {
    for (const block of blocks) {
      if (block.kind === "upload") add(block.assetUrl);
    }
  }
  const lost = new Set<string>();
  await Promise.all(
    [...paths].map(async (path) => {
      if (
        filesOfRule.has(path.trim().toLowerCase()) ||
        (await isFileGone(path))
      ) {
        lost.add(path);
      }
    }),
  );
  return lost;
}

/**
 * Turns the changes to a Rule nobody can save to any more into a draft for a
 * new one. `lostFiles` comes from {@link findLostFiles}.
 */
export function draftFromClosedRule(
  state: CreateFlowState,
  lostFiles: ReadonlySet<string>,
): CreateFlowState {
  const {
    editingPublishedRuleId: _id,
    editingRuleVersion: _version,
    // Both belong to people invited to the old Rule.
    inviteAttempt: _attempt,
    failedInviteEmails: _failed,
    ...answers
  } = state;
  // The old Rule was the one started.
  const draft: CreateFlowState = { ...answers, startCounted: true };
  if (lostFiles.size === 0) return draft;
  if (draft.communityAvatarUrl && lostFiles.has(draft.communityAvatarUrl)) {
    delete draft.communityAvatarUrl;
    delete draft.communityAvatarFileName;
  }
  const blocksById = draft.customMethodCardFieldBlocksById;
  if (blocksById) {
    draft.customMethodCardFieldBlocksById = Object.fromEntries(
      Object.entries(blocksById).map(([id, blocks]) => [
        id,
        blocks.map((block) => {
          if (
            block.kind !== "upload" ||
            !block.assetUrl ||
            !lostFiles.has(block.assetUrl)
          ) {
            return block;
          }
          const { assetUrl: _url, fileName: _name, ...empty } = block;
          return empty;
        }),
      ]),
    );
  }
  return draft;
}
