export const TEMPLATE_REVIEW_BACK_STORAGE_KEY = "cr.templateReviewBack";

export type TemplateReviewBackTarget = "/templates" | "/";

/**
 * Where template-detail Back should go when the user did not enter from
 * the in-flow catalog. `/templates` if they came from that catalog; Home
 * otherwise.
 */
export function templateReviewBackTargetFromReferrer(
  referrer: string | null | undefined,
): TemplateReviewBackTarget {
  if (!referrer) return "/";
  try {
    const url = new URL(referrer);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    if (path === "/templates") return "/templates";
  } catch {
    return "/";
  }
  return "/";
}

export function readStoredTemplateReviewBackTarget(): TemplateReviewBackTarget {
  if (typeof sessionStorage === "undefined") return "/";
  try {
    const stored = sessionStorage.getItem(TEMPLATE_REVIEW_BACK_STORAGE_KEY);
    return stored === "/templates" ? "/templates" : "/";
  } catch {
    return "/";
  }
}

export function captureTemplateReviewBackTarget(
  referrer: string | null | undefined,
): TemplateReviewBackTarget {
  const target = templateReviewBackTargetFromReferrer(referrer);
  try {
    sessionStorage.setItem(TEMPLATE_REVIEW_BACK_STORAGE_KEY, target);
  } catch {
    /* private mode */
  }
  return target;
}
