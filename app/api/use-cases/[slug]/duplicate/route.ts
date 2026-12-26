import messages from "../../../../../messages/en/index";
import { isDatabaseConfigured } from "../../../../../lib/server/env";
import { saveExampleCopy } from "../../../../../lib/server/exampleRuleCopy";
import {
  dbUnavailable,
  notFound,
  unauthorized,
} from "../../../../../lib/server/responses";
import { getSessionUser } from "../../../../../lib/server/session";
import { apiRoute } from "../../../../../lib/server/apiRoute";
import { resolveUseCaseCompletedRule } from "../../../../../lib/useCaseCompletedRule";
import { isUseCaseDetailSlug } from "../../../../../lib/useCaseSyntheticPost";
import { normalizePublishedDocumentForEdit } from "../../../../../lib/create/normalizePublishedDocumentForEdit";
import { findCopiedNameHit } from "../../../../../lib/create/copiedRuleDocument";

type RouteContext = { params: Promise<{ slug: string }> };

export const POST = apiRoute<RouteContext>(
  "useCases.bySlug.duplicate",
  async (request, context) => {
    if (!isDatabaseConfigured()) {
      return dbUnavailable();
    }

    const user = await getSessionUser();
    if (!user) {
      return unauthorized();
    }

    const { slug } = await context.params;
    if (!isUseCaseDetailSlug(slug)) {
      return notFound();
    }

    const resolved = resolveUseCaseCompletedRule(
      slug,
      messages.pages.useCasesCompletedRules,
    );
    if (!resolved) {
      return notFound();
    }

    const { fixture } = resolved;
    const document = normalizePublishedDocumentForEdit(fixture.document);
    return saveExampleCopy(request, user.id, {
      document,
      copiedFromTitle: fixture.title,
      copiedNameHit: findCopiedNameHit(
        document,
        fixture.title,
        fixture.shortName,
      ),
    });
  },
);
