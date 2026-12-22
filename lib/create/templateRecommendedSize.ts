import templateFacetFile from "../../data/templates/templateFacet.json";
import { SIZE_BANDS, type SizeBand } from "./deckTypes";

type TemplateFacetFile = Record<string, { size?: string[] }>;

const SIZE_RANGE: Record<SizeBand, { low: string; high: string }> = {
  oneMember: { low: "1", high: "1" },
  twoToFive: { low: "2", high: "5" },
  sixToTwelve: { low: "6", high: "12" },
  thirteenToOneHundred: { low: "13", high: "100" },
  oneHundredToOneHundredK: { low: "100", high: "100+" },
};

export type TemplateRecommendedSizeCopy = {
  recommendedSize: string;
  recommendedSizeOne: string;
  recommendedSizeMoreThan: string;
};

function sizeBandsForSlug(slug: string): SizeBand[] {
  const sizes = (templateFacetFile as TemplateFacetFile)[slug]?.size;
  if (!Array.isArray(sizes)) return [];
  return SIZE_BANDS.filter((band) => sizes.includes(band));
}

/**
 * Opening subline for template detail, e.g. “For 2 to 12 members.”
 * Solo is dropped when the template also names a larger band.
 */
export function templateRecommendedSizeLine(
  slug: string,
  copy: TemplateRecommendedSizeCopy,
): string {
  const bands = sizeBandsForSlug(slug);
  if (bands.length === 0) return "";
  const withoutSolo = bands.filter((band) => band !== "oneMember");
  const use = withoutSolo.length > 0 ? withoutSolo : bands;
  const first = use[0];
  const last = use[use.length - 1];
  if (!first || !last) return "";
  if (first === "oneMember" && last === "oneMember") {
    return copy.recommendedSizeOne;
  }
  if (
    first === "oneHundredToOneHundredK" &&
    last === "oneHundredToOneHundredK"
  ) {
    return copy.recommendedSizeMoreThan;
  }
  const low = SIZE_RANGE[first].low;
  const high =
    last === "oneHundredToOneHundredK" ? "100+" : SIZE_RANGE[last].high;
  if (low === high) {
    return copy.recommendedSize.replace("{range}", low);
  }
  return copy.recommendedSize.replace("{range}", `${low} to ${high}`);
}
