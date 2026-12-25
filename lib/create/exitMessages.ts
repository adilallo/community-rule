import { createOneTimeMessage } from "../oneTimeMessage";

/** Save and exit ends on Profile, which says it once. */
export const draftSavedMessage = createOneTimeMessage(
  "communityrule.draft-saved",
);

/** The address a guest's link went to. Save and exit ends on Home, which names it once. */
export const saveLinkSentMessage = createOneTimeMessage(
  "communityrule.save-link-sent",
);
