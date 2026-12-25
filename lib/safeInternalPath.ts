/** Allow only same-origin relative paths for open redirects after auth. */
export function safeInternalPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/")) return "/";
  // Browsers read `\` as `/` and drop tabs and line breaks, so `/\host` leaves the site.
  if (/^\/[\\/]|[\t\n\r]/.test(next)) return "/";
  return next;
}
