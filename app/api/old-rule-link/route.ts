import { NextResponse, type NextRequest } from "next/server";
import { isArchivedRuleId } from "../../../lib/archivedRule";
import { TEMPLATE_PAGE_BY_OLD_NAME } from "../../../lib/oldSiteRedirects.mjs";
import { apiRoute } from "../../../lib/server/apiRoute";
import { notFound } from "../../../lib/server/responses";

/** `/archive` itself is no page, so a number that cannot be one is not found. */
function pageFor(id: string): string {
  return (
    TEMPLATE_PAGE_BY_OLD_NAME.get(id) ??
    (isArchivedRuleId(id) ? `/archive/${id}` : "/archive")
  );
}

/** Answers `/create?r=<number>`, see `OLD_RULE_LINKS`. */
export const GET = apiRoute("oldRuleLink.get", (request: NextRequest) => {
  const id = request.nextUrl.searchParams.get("r");
  if (!id) return notFound();
  // Relative: behind the proxy the server does not know its public address.
  return new NextResponse(null, {
    status: 308,
    headers: { location: pageFor(id) },
  });
});
