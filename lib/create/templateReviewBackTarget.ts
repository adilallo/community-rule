export const TEMPLATE_REVIEW_BACK_STORAGE_KEY = "cr.templateReviewBack";

export type TemplateReviewBackTarget = "/templates" | "/";

function normalizePathname(pathname: string): string {
  return pathname.replace(/\/+$/, "") || "/";
}

function writeTemplateReviewBackTarget(target: TemplateReviewBackTarget): void {
  try {
    sessionStorage.setItem(TEMPLATE_REVIEW_BACK_STORAGE_KEY, target);
  } catch {
    /* private mode */
  }
}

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
    const path = normalizePathname(url.pathname);
    if (path === "/templates") return "/templates";
  } catch {
    return "/";
  }
  return "/";
}

/**
 * Classify a same-app pathname as a template-detail Back target.
 * Returns null for the detail page itself and other unknown routes so a
 * refresh cannot overwrite a stored `/templates` return.
 */
export function templateReviewBackTargetFromPath(
  pathname: string | null | undefined,
): TemplateReviewBackTarget | null {
  if (!pathname) return null;
  const path = normalizePathname(pathname);
  if (path === "/templates") return "/templates";
  if (path === "/") return "/";
  return null;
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

/**
 * Record the catalog the reader is actually on when they open a template
 * (Home cards vs `/templates`). Next.js client navigations do not update
 * `document.referrer`.
 */
export function rememberTemplateReviewBackFromPath(
  pathname: string | null | undefined,
): TemplateReviewBackTarget | null {
  const target = templateReviewBackTargetFromPath(pathname);
  if (target == null) return readStoredTemplateReviewBackTarget();
  writeTemplateReviewBackTarget(target);
  return target;
}

/**
 * Full-page loads can still carry a useful referrer. Only promote
 * `/templates` — never write Home over a stored catalog return.
 */
export function absorbTemplateReviewReferrer(
  referrer: string | null | undefined,
): TemplateReviewBackTarget {
  const fromRef = templateReviewBackTargetFromReferrer(referrer);
  if (fromRef === "/templates") {
    writeTemplateReviewBackTarget("/templates");
    return "/templates";
  }
  return readStoredTemplateReviewBackTarget();
}
