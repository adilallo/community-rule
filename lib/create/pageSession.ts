/**
 * `sessionStorage`, and this page's memory when the browser refuses it. With
 * all site data blocked even naming `sessionStorage` throws.
 */
const unstored = new Map<string, string>();

export function readPageSession(key: string): string | null {
  const text = unstored.get(key);
  if (text !== undefined) return text;
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

export function removePageSession(key: string): void {
  unstored.delete(key);
  try {
    sessionStorage.removeItem(key);
  } catch {
    // Nothing is stored there.
  }
}

export function writePageSession(key: string, text: string): void {
  if (typeof window === "undefined") return;
  // First, so a refused write leaves no older text for the next page load.
  removePageSession(key);
  try {
    sessionStorage.setItem(key, text);
  } catch {
    unstored.set(key, text);
  }
}
