const MOST_SECONDS_SHOWN = 90;

/** @param t Reads `messages/en/pages/login.json`. */
export function loginLinkWaitMessage(
  {
    retryAfterMs,
    isNetworkFull,
  }: { retryAfterMs: number; isNetworkFull?: boolean },
  t: (_key: string) => string,
): string {
  const seconds = Math.ceil(retryAfterMs / 1000);
  if (isNetworkFull && seconds > MOST_SECONDS_SHOWN) {
    return t("errors.networkFullMinutes").replace(
      "{minutes}",
      String(Math.ceil(seconds / 60)),
    );
  }
  const key = isNetworkFull ? "errors.networkFull" : "errors.rateLimited";
  return seconds === 1
    ? t(`${key}One`)
    : t(key).replace("{seconds}", String(seconds));
}
