/** This instance's own address, or undefined when unset or not an http(s) URL. */
export function cloudronAppOrigin(): string | undefined {
  const raw = process.env.CLOUDRON_APP_ORIGIN?.trim();
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    // `localhost:3000` parses, with "localhost:" as its protocol.
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.origin
      : undefined;
  } catch {
    return undefined;
  }
}
