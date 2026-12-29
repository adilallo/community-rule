import {
  findCopiedNameHit,
  findTeamPeopleHit,
  stripCopiedRuleDocument,
} from "../../../../lib/create/copiedRuleDocument";
import { TEAM_RULE_TITLE } from "../../../../lib/create/teamRule";
import { apiRoute } from "../../../../lib/server/apiRoute";
import { isDatabaseConfigured } from "../../../../lib/server/env";
import { saveExampleCopy } from "../../../../lib/server/exampleRuleCopy";
import { dbUnavailable, unauthorized } from "../../../../lib/server/responses";
import { getSessionUser } from "../../../../lib/server/session";
import { loadTeamRuleDocument } from "../../../../lib/server/teamRule";

export const POST = apiRoute("teamRule.duplicate", async (request) => {
  if (!isDatabaseConfigured()) {
    return dbUnavailable();
  }

  const user = await getSessionUser();
  if (!user) {
    return unauthorized();
  }

  // Not normalized for editing: the cards that makes would print a consensus
  // level the team never wrote.
  const document = stripCopiedRuleDocument(await loadTeamRuleDocument());
  return saveExampleCopy(request, user.id, {
    document,
    copiedFromTitle: TEAM_RULE_TITLE,
    copiedNameHit:
      findTeamPeopleHit(document) ??
      findCopiedNameHit(document, TEAM_RULE_TITLE),
  });
});
