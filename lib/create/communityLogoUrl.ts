/** The community's uploaded logo, from a draft or a finished Rule. Null when there is none. */
export function communityLogoUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}
