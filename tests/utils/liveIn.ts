import { vi } from "vitest";

/**
 * Puts the test in a time zone until `vi.unstubAllGlobals()`. Setting TZ does
 * nothing in a worker thread. Only a date made from its parts and
 * `toLocaleDateString` follow the zone: a page that makes its date another way
 * would pass in every zone.
 */
export function liveIn(timeZone: string) {
  const RealDate = Date;
  const offsetAt = (at: number) => {
    const clock = new RealDate(at).toLocaleString("sv-SE", { timeZone });
    return RealDate.parse(`${clock.replace(" ", "T")}Z`) - at;
  };
  const fromParts = (parts: number[]) => {
    const clock = RealDate.UTC(...(parts as [number, number]));
    return clock - offsetAt(clock - offsetAt(clock));
  };

  class ZonedDate extends RealDate {
    constructor(...parts: number[]) {
      super(...((parts.length < 2 ? parts : [fromParts(parts)]) as [number]));
    }

    toLocaleDateString(
      locales?: Intl.LocalesArgument,
      options?: Intl.DateTimeFormatOptions,
    ) {
      return super.toLocaleDateString(locales, { timeZone, ...options });
    }
  }
  vi.stubGlobal("Date", ZonedDate);
}
