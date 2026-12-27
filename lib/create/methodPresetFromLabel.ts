import { readMethodPresetsForFacetGroup } from "./customRuleFacets";
import type { TemplateFacetGroupKey } from "./templateReviewMapping";

export type MethodPreset = { id: string; label: string };

/**
 * Reverse-lookup a preset id by label for the template-sections path, where
 * chips carry entry titles rather than ids. Used to recover an overrideKey
 * for chips the user sees on a "Use without changes" template review.
 */
export function overrideKeyForLabel(
  label: string,
  methods: readonly MethodPreset[],
): string | null {
  const normalized = label.trim().toLowerCase();
  if (normalized.length === 0) return null;
  for (const m of methods) {
    if (m.label.trim().toLowerCase() === normalized) return m.id;
  }
  return null;
}

export function methodsForGroup(
  groupKey: TemplateFacetGroupKey | null,
): readonly MethodPreset[] {
  if (groupKey == null) return [];
  return readMethodPresetsForFacetGroup(groupKey);
}

/**
 * Resolve a preset method id from a chip label (template sections / display
 * enrichment where entries carry titles but not stable ids).
 */
export function resolveMethodPresetIdFromLabel(
  label: string,
  groupKey: TemplateFacetGroupKey,
): string | null {
  if (groupKey === "coreValues") return null;
  return overrideKeyForLabel(label, methodsForGroup(groupKey));
}
