/** Client max lengths that match `createFlowSchemas` so a save cannot fail on length the screens allowed. */

export const CREATE_FLOW_CITY_MAX_CHARS = 200;
export const CREATE_FLOW_DESCRIPTION_MAX_CHARS = 200;
export const CREATE_FLOW_VALUE_TEXT_MAX_CHARS = 8000;
export const CREATE_FLOW_CARD_PART_MAX_CHARS = 8000;
export const CREATE_FLOW_BADGE_OPTION_MAX_CHARS = 200;

export function clampCreateFlowField(
  value: string,
  maxChars: number,
): string {
  return value.length <= maxChars ? value : value.slice(0, maxChars);
}
