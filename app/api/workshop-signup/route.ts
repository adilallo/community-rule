import { NextRequest, NextResponse } from "next/server";
import { apiRoute } from "../../../lib/server/apiRoute";
import { getPublicOrigin } from "../../../lib/server/publicOrigin";
import { errorJson } from "../../../lib/server/responses";
import { submitWorkshopSignup } from "../../../lib/server/workshopSignup";
import {
  renderWorkshopSignupFormPage,
  type WorkshopSignupFormProblem,
} from "../../../lib/server/workshopSignupFormPage";
import { readLimitedJson } from "../../../lib/server/validation/requestBody";
import { workshopSignupFromFormData } from "../../../lib/server/validation/workshopSignupSchemas";
import { WORKSHOP_SIGNUP_ANCHOR_ID } from "../../../lib/workshopSignup";

const SCOPE = "workshop-signup.submit";

/** A full form is under 20 KB even with every character percent-encoded. */
const MAX_BODY_BYTES = 64 * 1024;

const PROBLEM_STATUS: Record<WorkshopSignupFormProblem, number> = {
  invalid: 400,
  rate_limited: 429,
  failed: 502,
};

function wantsHtmlForm(request: NextRequest): boolean {
  const type = request.headers.get("content-type") ?? "";
  return (
    type.includes("application/x-www-form-urlencoded") ||
    type.includes("multipart/form-data")
  );
}

async function readLimitedForm(
  request: NextRequest,
): Promise<
  { ok: true; value: FormData } | { ok: false; response: NextResponse }
> {
  const body = await request.arrayBuffer();
  if (body.byteLength > MAX_BODY_BYTES) {
    return {
      ok: false,
      response: errorJson(
        "payload_too_large",
        `Request body must be at most ${MAX_BODY_BYTES} bytes`,
        413,
      ),
    };
  }
  try {
    const value = await new Response(body, {
      headers: { "content-type": request.headers.get("content-type") ?? "" },
    }).formData();
    return { ok: true, value };
  } catch {
    return {
      ok: false,
      response: errorJson("validation_error", "Invalid form body", 400),
    };
  }
}

function workshopsUrl(
  request: NextRequest,
  params: Record<string, string> = {},
): URL {
  const url = new URL("/workshops", getPublicOrigin(request));
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  url.hash = WORKSHOP_SIGNUP_ANCHOR_ID;
  return url;
}

/** Someone who reloads or bookmarks the form page this route answers with. */
export const GET = apiRoute(SCOPE, (request: NextRequest) =>
  NextResponse.redirect(workshopsUrl(request), 303),
);

export const POST = apiRoute(
  SCOPE,
  async (request: NextRequest, _ctx, { requestId }) => {
    const htmlForm = wantsHtmlForm(request);

    let raw: unknown;
    let startedAt: number | null = null;
    if (htmlForm) {
      const form = await readLimitedForm(request);
      if (form.ok === false) return form.response;
      const parsed = workshopSignupFromFormData(form.value);
      startedAt = parsed.startedAt;
      raw = {
        ...parsed.values,
        company_website: parsed.honeypot,
        startedAt,
      };
    } else {
      const parsedBody = await readLimitedJson(request, MAX_BODY_BYTES);
      if (parsedBody.ok === false) return parsedBody.response;
      raw = parsedBody.value;
    }

    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      request.headers.get("x-real-ip") ??
      "unknown";
    const result = await submitWorkshopSignup(raw, requestId, {
      ip,
      origin: getPublicOrigin(request),
    });
    const problem: WorkshopSignupFormProblem | null =
      result.status === "sent"
        ? null
        : result.status === "unavailable"
          ? "failed"
          : result.status;

    if (htmlForm) {
      if (!problem) {
        return NextResponse.redirect(
          workshopsUrl(request, {
            signup: "sent",
            band: result.largeOrganization ? "large" : "standard",
          }),
          303,
        );
      }
      return new NextResponse(
        renderWorkshopSignupFormPage({
          problem,
          message: result.message,
          values: result.values,
          fieldErrors: result.fieldErrors,
          startedAt,
        }),
        {
          status: PROBLEM_STATUS[problem],
          headers: {
            "content-type": "text/html; charset=utf-8",
            "cache-control": "no-store",
          },
        },
      );
    }

    if (problem === "invalid") {
      return NextResponse.json(
        {
          ok: false,
          status: "invalid",
          fieldErrors: result.fieldErrors,
          values: result.values,
        },
        { status: 400 },
      );
    }

    if (problem) {
      return NextResponse.json(
        { ok: false, status: problem, message: result.message },
        { status: PROBLEM_STATUS[problem] },
      );
    }

    return NextResponse.json({
      ok: true,
      status: "sent",
      largeOrganization: result.largeOrganization,
    });
  },
);
