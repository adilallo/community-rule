import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../../lib/server/db";
import { isDatabaseConfigured } from "../../../../lib/server/env";
import {
  conflict,
  dbUnavailable,
  unauthorized,
} from "../../../../lib/server/responses";
import {
  overReaderCap,
  readerCapReached,
} from "../../../../lib/server/accountCaps";
import { getSessionUser } from "../../../../lib/server/session";
import { refuseUnlessShownAccount } from "../../../../lib/server/shownAccount";
import { apiRoute } from "../../../../lib/server/apiRoute";
import {
  draftRevisionSchema,
  putDraftBodySchema,
} from "../../../../lib/server/validation/createFlowSchemas";
import { readLimitedJson } from "../../../../lib/server/validation/requestBody";
import { jsonFromZodError } from "../../../../lib/server/validation/zodHttp";
import type { CreateFlowState } from "../../../(app)/create/types";
import {
  deleteRuleDraftForUser,
  saveRuleDraftForUser,
} from "../../../../lib/server/ruleDrafts";
import { linkUploadsToDraft } from "../../../../lib/server/uploads/linkUploads";

export const GET = apiRoute("drafts.me.get", async (request: NextRequest) => {
  if (!isDatabaseConfigured()) {
    return dbUnavailable();
  }

  const user = await getSessionUser();
  if (!user) {
    return unauthorized();
  }
  const refused = refuseUnlessShownAccount(request, user.id);
  if (refused) return refused;

  const draft = await prisma.ruleDraft.findUnique({
    where: { userId: user.id },
  });

  return NextResponse.json({
    draft: draft
      ? { payload: draft.payload, updatedAt: draft.updatedAt }
      : null,
  });
});

export const PUT = apiRoute("drafts.me.put", async (request: NextRequest) => {
  if (!isDatabaseConfigured()) {
    return dbUnavailable();
  }

  const user = await getSessionUser();
  if (!user) {
    return unauthorized();
  }
  const refused = refuseUnlessShownAccount(request, user.id);
  if (refused) return refused;

  const parsedBody = await readLimitedJson(request);
  if (parsedBody.ok === false) {
    return parsedBody.response;
  }

  const validated = putDraftBodySchema.safeParse(parsedBody.value);
  if (!validated.success) {
    return jsonFromZodError(validated.error);
  }

  const { payload } = validated.data;
  if (overReaderCap(payload.stakeholderEmails, user.email)) {
    return readerCapReached();
  }

  const result = await saveRuleDraftForUser(
    user.id,
    payload as CreateFlowState,
  );
  if (result.status === "wouldEmpty") {
    return conflict(
      "This save would replace a fuller saved draft with an empty one.",
    );
  }
  if (result.status === "anotherDraft") {
    return conflict(
      "This save would replace another draft. To replace it, send its time as serverDraftRevision.",
      { anotherDraft: result.revision },
    );
  }
  if (result.status === "alreadyFinished") {
    return NextResponse.json({ draft: null, alreadyFinished: true });
  }
  const { draft } = result;
  await linkUploadsToDraft({
    draftId: draft.id,
    payload,
    userId: user.id,
  });

  return NextResponse.json({
    draft: { payload: draft.payload, updatedAt: draft.updatedAt },
  });
});

/** With `?revision=` only that save is removed; a newer one stays. */
export const DELETE = apiRoute(
  "drafts.me.delete",
  async (request: NextRequest) => {
    if (!isDatabaseConfigured()) {
      return dbUnavailable();
    }

    const user = await getSessionUser();
    if (!user) {
      return unauthorized();
    }
    const refused = refuseUnlessShownAccount(request, user.id);
    if (refused) return refused;

    const revision = draftRevisionSchema
      .optional()
      .safeParse(request.nextUrl.searchParams.get("revision") ?? undefined);
    if (!revision.success) {
      return jsonFromZodError(revision.error);
    }

    // Idempotent: missing draft is a no-op so callers can fire-and-forget after
    // publish / exit without worrying about prior state.
    await deleteRuleDraftForUser(
      user.id,
      revision.data ? { revision: revision.data } : undefined,
    );

    return NextResponse.json({ ok: true });
  },
);
