/**
 * Most dialogs keep typed words to themselves until their button is pressed, so
 * leaving the page under an open one loses them.
 */
export function isCreateDialogOpen(): boolean {
  return document.querySelector('[role="dialog"][aria-modal="true"]') !== null;
}
