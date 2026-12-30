import { NextRequest, NextResponse } from "next/server";
import { isDatabaseConfigured } from "../../../lib/server/env";
import {
  conflict,
  dbUnavailable,
  errorJson,
  serverMisconfigured,
  unauthorized,
  rateLimited,
} from "../../../lib/server/responses";
import { getSessionUser } from "../../../lib/server/session";
import { refuseUnlessShownAccount } from "../../../lib/server/shownAccount";
import { apiRoute } from "../../../lib/server/apiRoute";
import {
  ACCOUNT_UPLOAD_CAP_MESSAGE,
  GUEST_UPLOAD_CAP_MESSAGE,
  GUEST_UPLOAD_DAILY_BYTES,
  GUEST_UPLOAD_DAILY_COUNT,
  capReached,
} from "../../../lib/server/accountCaps";
import {
  guestUploadQuotaAllows,
  rateLimitHits,
  recordGuestUpload,
} from "../../../lib/server/rateLimit";
import { saveCreateFlowUpload } from "../../../lib/server/uploads/saveCreateFlowUpload";
import { issueGuestUploadGrantCookie } from "../../../lib/server/uploads/uploadGrantCookie";
import { getUploadRootFromEnv } from "../../../lib/server/uploads/uploadRoot";
import {
  CREATE_FLOW_UPLOAD_MAX_BYTES,
  maxBytesForPurpose,
  type CreateFlowUploadPurpose,
} from "../../../lib/server/uploads/uploadConstants";
import type { CreateFlowUploadValidationReason } from "../../../lib/create/createFlowUploadValidation";

function asUploadedBlob(value: FormDataEntryValue | null): Blob | null {
  if (typeof value !== "object" || value === null) return null;
  const candidate = value as Partial<Blob>;
  if (typeof candidate.arrayBuffer !== "function") return null;
  if (typeof candidate.size !== "number") return null;
  return value as Blob;
}

function isPurpose(x: string): x is CreateFlowUploadPurpose {
  return x === "communityAvatar" || x === "customMethodAttachment";
}

function clientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown"
  );
}

/** A fixed wait between two uploads would refuse a second picture picked right after the first. */
const UPLOADS_PER_MINUTE = 12;
const UPLOAD_WINDOW_MS = 60_000;

function messageForValidationReason(
  reason: CreateFlowUploadValidationReason,
): string {
  switch (reason) {
    case "empty":
      return "File is empty.";
    case "tooLarge":
      return "File exceeds the maximum allowed size for this upload purpose.";
    case "svg":
      return "SVG uploads are not allowed.";
    case "undecodable":
      return "File could not be decoded as a valid image.";
    case "invalidType":
      return "File type is not allowed for this upload purpose.";
  }
}

const GUEST_MULTIPART_OVERHEAD_BYTES = 64 * 1024;

export const POST = apiRoute("uploads.post", async (request: NextRequest) => {
  if (!isDatabaseConfigured()) {
    return dbUnavailable();
  }

  const user = await getSessionUser();
  const refused = refuseUnlessShownAccount(request, user?.id ?? null);
  if (refused) return refused;

  const ip = clientIp(request);

  if (!user) {
    const rawLength = request.headers.get("content-length");
    const contentLength = rawLength == null ? Number.NaN : Number(rawLength);
    if (!Number.isFinite(contentLength) || contentLength <= 0) {
      return errorJson(
        "payload_too_large",
        "Upload size is required before the file is read.",
        411,
      );
    }
    if (
      contentLength >
      CREATE_FLOW_UPLOAD_MAX_BYTES + GUEST_MULTIPART_OVERHEAD_BYTES
    ) {
      return errorJson(
        "payload_too_large",
        messageForValidationReason("tooLarge"),
        413,
        { details: { reason: "tooLarge" } },
      );
    }
    if (
      !guestUploadQuotaAllows(ip, contentLength, {
        count: GUEST_UPLOAD_DAILY_COUNT,
        bytes: GUEST_UPLOAD_DAILY_BYTES,
      })
    ) {
      return capReached(GUEST_UPLOAD_CAP_MESSAGE);
    }
  }

  let formData: FormData | null = null;
  try {
    formData = await request.formData();
  } catch {
    formData = null;
  }

  const purposeRaw = formData?.get("purpose");
  // A guest publishes before they have a session. Only the community logo
  // can be stored without one; attachments stay signed-in. A body that
  // cannot be parsed is not a logo upload.
  if (!user && purposeRaw !== "communityAvatar") {
    return unauthorized();
  }

  if (!getUploadRootFromEnv()) {
    return serverMisconfigured(
      "File uploads are not configured (UPLOAD_ROOT is unset).",
    );
  }

  if (!formData) {
    return errorJson(
      "payload_too_large",
      "Upload body is too large or malformed.",
      413,
    );
  }

  const file = asUploadedBlob(formData.get("file"));

  const rl = rateLimitHits(
    user ? `upload:${user.id}` : `upload-anon:${ip}`,
    UPLOADS_PER_MINUTE,
    UPLOAD_WINDOW_MS,
  );
  if (rl.ok === false) {
    return rateLimited(rl.retryAfterMs);
  }

  if (typeof purposeRaw !== "string" || !isPurpose(purposeRaw)) {
    return errorJson(
      "validation_error",
      "Invalid or missing `purpose` (expected communityAvatar | customMethodAttachment).",
      400,
    );
  }

  if (!file) {
    return errorJson(
      "validation_error",
      "Missing `file` field (multipart file).",
      400,
    );
  }

  if (file.size === 0) {
    return errorJson("validation_error", messageForValidationReason("empty"), 400, {
      details: { reason: "empty" },
    });
  }

  if (
    file.size > CREATE_FLOW_UPLOAD_MAX_BYTES ||
    file.size > maxBytesForPurpose(purposeRaw)
  ) {
    return errorJson(
      "payload_too_large",
      messageForValidationReason("tooLarge"),
      413,
      { details: { reason: "tooLarge" } },
    );
  }

  const buf = Buffer.from(await file.arrayBuffer());

  const saved = await saveCreateFlowUpload({
    purpose: purposeRaw,
    buffer: buf,
    userId: user?.id ?? null,
  });

  if ("error" in saved) {
    if (saved.error === "misconfigured") {
      return serverMisconfigured(
        "File uploads are not configured (UPLOAD_ROOT is unset).",
      );
    }
    if (saved.error === "noRoom") {
      return conflict(ACCOUNT_UPLOAD_CAP_MESSAGE, { reason: "noRoom" });
    }
    const reason = saved.reason ?? "invalidType";
    if (reason === "tooLarge") {
      return errorJson(
        "payload_too_large",
        messageForValidationReason("tooLarge"),
        413,
        { details: { reason } },
      );
    }
    return errorJson(
      "validation_error",
      messageForValidationReason(reason),
      400,
      { details: { reason } },
    );
  }

  if (!user) {
    recordGuestUpload(ip, saved.byteLength);
    try {
      await issueGuestUploadGrantCookie(saved.id);
    } catch {
      // Cookie is best-effort; the file is already stored.
    }
  }

  return NextResponse.json({
    url: saved.urlPath,
    id: saved.id,
    mimeType: saved.mimeType,
    byteLength: saved.byteLength,
  });
});
