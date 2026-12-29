import { describe, expect, it } from "vitest";
import { loginLinkWaitMessage } from "../../lib/create/loginLinkWait";
import login from "../../messages/en/pages/login.json";

const t = (key: string) =>
  login.errors[key.replace("errors.", "") as keyof typeof login.errors];

describe("loginLinkWaitMessage", () => {
  it.each([
    [900, false, "Too many requests. Try again in 1 second."],
    [59_001, false, "Too many requests. Try again in 60 seconds."],
    [1_000, true, "1 second."],
    [2_000, true, "2 seconds."],
    [90_000, true, "90 seconds."],
    [90_001, true, "2 minutes."],
    [120_001, true, "3 minutes."],
    [3_600_000, true, "60 minutes."],
  ])(
    "for %i ms (network: %s) ends in %s",
    (retryAfterMs, isNetworkFull, end) => {
      const words = loginLinkWaitMessage({ retryAfterMs, isNetworkFull }, t);
      expect(words.endsWith(end)).toBe(true);
      expect(words.startsWith("Many people on this network")).toBe(
        isNetworkFull,
      );
    },
  );
});
