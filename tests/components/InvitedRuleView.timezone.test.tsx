import { afterEach, describe, expect, it, vi } from "vitest";
import { act } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import "@testing-library/jest-dom/vitest";
import { InvitedRuleView } from "../../app/(app)/invite/_components/InvitedRuleView";
import { AuthModalProvider } from "../../app/contexts/AuthModalContext";
import { MessagesProvider } from "../../app/contexts/MessagesContext";
import { emptyRuleAgreement } from "../../lib/ruleAgreement";
import { RULE_VISIBILITY } from "../../lib/ruleVisibility";
import messages from "../../messages/en/index";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/invite/rule-1",
  useSearchParams: () => new URLSearchParams(),
}));

const page = (
  <MessagesProvider messages={messages}>
    <AuthModalProvider>
      <InvitedRuleView
        ruleId="rule-1"
        title="Juniper Street Food Share"
        summary={null}
        document={{ sections: [] }}
        updatedAt="2026-11-03T02:00:00.000Z"
        inviterEmail="maya@example.org"
        ownerEmail="maya@example.org"
        visibility={RULE_VISIBILITY.private}
        agreement={emptyRuleAgreement()}
        viewerEmail="reader@example.org"
        countsSpoken="zero values"
      />
    </AuthModalProvider>
  </MessagesProvider>
);

/** Setting TZ does nothing in a worker thread, so the zone goes in here. */
function liveIn(timeZone: string) {
  vi.spyOn(Date.prototype, "toLocaleDateString").mockImplementation(function (
    this: Date,
    locales,
    options,
  ) {
    return new Intl.DateTimeFormat(locales, {
      ...options,
      timeZone: options?.timeZone ?? timeZone,
    }).format(this);
  });
}

describe("InvitedRuleView date", () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([
    ["UTC", "America/Denver", "2 Nov 2026"],
    ["America/Denver", "UTC", "3 Nov 2026"],
    ["America/Denver", "Pacific/Kiritimati", "3 Nov 2026"],
  ])(
    "starts as a server in %s drew it and shows the day of a reader in %s",
    async (server, reader, day) => {
      const onRecoverableError = vi.fn();
      const box = document.createElement("div");
      liveIn(server);
      box.innerHTML = renderToString(page);
      liveIn(reader);
      const root = await act(async () =>
        hydrateRoot(box, page, { onRecoverableError }),
      );
      expect(onRecoverableError).not.toHaveBeenCalled();
      expect(box).toHaveTextContent(day);
      act(() => root.unmount());
    },
  );
});
