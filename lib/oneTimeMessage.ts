/**
 * A message one page leaves for the next one. Reading takes it, so a reload
 * does not repeat it. With storage off the next page opens without it.
 */
export function createOneTimeMessage(key: string) {
  return {
    leave(text = "1"): void {
      try {
        window.sessionStorage.setItem(key, text);
      } catch {
        // See above.
      }
    },
    take(): string | null {
      try {
        const left = window.sessionStorage.getItem(key);
        window.sessionStorage.removeItem(key);
        return left;
      } catch {
        return null;
      }
    },
  };
}
