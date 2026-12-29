/**
 * Replaces the words in a text box the way typing does, so the browser's own
 * Undo brings them back. Setting the value from code clears that history.
 * `execCommand` is deprecated, but nothing else writes to it.
 */
export function replaceTextAsTyped(
  id: string,
  text: string,
  onChange: (_value: string) => void,
): void {
  const field = document.getElementById(id);
  if (!(field instanceof HTMLTextAreaElement)) return onChange(text);
  field.focus();
  field.select();
  if (!document.execCommand?.("insertText", false, text)) onChange(text);
}
