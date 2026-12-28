import type { CommunityPlace } from "./communityPlace";

/**
 * Up to four places that match. Rejects when the search did not work, which
 * is not the same as finding nothing. The text goes in the body, because an
 * address ends up in logs.
 */
export async function searchPlaces(
  text: string,
  signal: AbortSignal,
): Promise<CommunityPlace[]> {
  const response = await fetch("/api/places/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
    signal,
  });
  if (!response.ok) throw new Error(`Place search: ${response.status}`);
  const { places } = (await response.json()) as { places?: unknown };
  if (!Array.isArray(places)) throw new Error("Place search: no list");
  return places as CommunityPlace[];
}
