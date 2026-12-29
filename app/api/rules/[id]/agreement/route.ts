import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../../../lib/server/db";
import { isDatabaseConfigured } from "../../../../../lib/server/env";
import { apiRoute } from "../../../../../lib/server/apiRoute";
import { browserHoldsClaimForHash } from "../../../../../lib/server/guestRuleClaim";
import {
  dbUnavailable,
  notFound,
  unauthorized,
} from "../../../../../lib/server/responses";
import {
  RULE_READER_SELECT,
  logPrivilegedRuleRead,
  refuseRuleRequest,
  ruleReadAccess,
} from "../../../../../lib/server/ruleAccess";
import { isRuleAdmin } from "../../../../../lib/server/ruleAdmins";
import { getSessionUser } from "../../../../../lib/server/session";
import { patchRuleAgreementBodySchema } from "../../../../../lib/server/validation/createFlowSchemas";
import { readLimitedJson } from "../../../../../lib/server/validation/requestBody";
import { jsonFromZodError } from "../../../../../lib/server/validation/zodHttp";

type RouteContext = { params: Promise<{ id: string }> };

export const PATCH = apiRoute<RouteContext>(
  "rules.agreement.patch",
  async (request: NextRequest, context) => {
    if (!isDatabaseConfigured()) {
      return dbUnavailable();
    }

    const user = await getSessionUser();
    const { id } = await context.params;

    const row = await prisma.publishedRule.findUnique({
      where: { id },
      select: RULE_READER_SELECT,
    });
    const claimUpdate =
      row != null &&
      row.userId == null &&
      (await browserHoldsClaimForHash(row.claimTokenHash));

    if (!row) {
      return user ? notFound() : unauthorized();
    }
    if (!user && !claimUpdate) {
      return unauthorized();
    }
    const isAdmin = isRuleAdmin(user);
    if (user && row.userId !== user.id && !claimUpdate && !isAdmin) {
      return refuseRuleRequest(
        row,
        user,
        "You do not have permission to update this rule",
      );
    }

    const parsedBody = await readLimitedJson(request);
    if (parsedBody.ok === false) {
      return parsedBody.response;
    }
    const validated = patchRuleAgreementBodySchema.safeParse(parsedBody.value);
    if (!validated.success) {
      return jsonFromZodError(validated.error);
    }

    const { date, how } = validated.data;
    const access = await ruleReadAccess(row, user);
    const updated = await prisma.$transaction(async (tx) => {
      await logPrivilegedRuleRead(
        row.id,
        access,
        request.nextUrl.pathname,
        !claimUpdate,
        tx,
      );
      return tx.publishedRule.update({
        where: { id: row.id },
        data: {
          agreementRecordedAt: date || how ? new Date() : null,
          agreementDate: date,
          agreementHow: how,
          agreementChanged: false,
        },
        select: {
          agreementRecordedAt: true,
          agreementDate: true,
          agreementHow: true,
          agreementChanged: true,
        },
      });
    });

    return NextResponse.json({
      agreement: {
        recorded: updated.agreementRecordedAt != null,
        date: updated.agreementDate,
        how: updated.agreementHow,
        changed: updated.agreementChanged,
      },
    });
  },
);
