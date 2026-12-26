import { useState } from "react";

/**
 * True once `section` has changed. What a dialog opens with does not fade,
 * because the dialog itself does.
 */
export function useFadesIn(section: string | undefined): boolean {
  const [shown, setShown] = useState({ section, fadesIn: false });
  if (shown.section !== section) setShown({ section, fadesIn: true });
  return shown.fadesIn;
}
