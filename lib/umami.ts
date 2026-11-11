/**
 * Optional Umami tracker. Unset env vars mean no script ships.
 * Cookie-free mode is an Umami server setting, not this snippet.
 */
export function umamiTracker(): { src: string; websiteId: string } | null {
  const src = process.env.NEXT_PUBLIC_UMAMI_SRC?.trim() ?? "";
  const websiteId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID?.trim() ?? "";
  if (!src || !websiteId) return null;
  try {
    const url = new URL(src);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return { src: url.href, websiteId };
  } catch {
    return null;
  }
}
