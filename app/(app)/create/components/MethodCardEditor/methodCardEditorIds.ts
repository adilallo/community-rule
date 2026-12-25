/** Focus finds these again after a section closes. */
export const ADD_PART_ROW_ID = "card-add-part";
export const EDIT_NAME_BUTTON_ID = "card-edit-name";

export function partRowId(partId: string): string {
  return `card-part-${partId}`;
}
