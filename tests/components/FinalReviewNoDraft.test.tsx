import { StrictMode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders as render, waitFor } from "../utils/test-utils";
import { FinalReviewScreen } from "../../app/(app)/create/screens/review/FinalReviewScreen";
import {
  isStoredAnonymousDraftNewer,
  writeAnonymousCreateFlowState,
} from "../../app/(app)/create/utils/anonymousDraftStorage";

const replace = vi.fn();
const router = { push: vi.fn(), replace, back: vi.fn(), prefetch: vi.fn() };

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => "/create/final-review",
  useSearchParams: () => new URLSearchParams(),
}));

describe("a final review link", () => {
  beforeEach(() => {
    replace.mockClear();
    window.localStorage.clear();
  });

  it("goes to the start of the flow when there is no draft", async () => {
    render(<FinalReviewScreen />);
    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith("/create/informational"),
    );
  });

  it("goes there too when the browser only remembers a step", async () => {
    writeAnonymousCreateFlowState({ currentStep: "final-review" });
    render(<FinalReviewScreen />);
    await waitFor(() => expect(replace).toHaveBeenCalled());
  });

  it("stays when the browser holds a draft", () => {
    writeAnonymousCreateFlowState({ title: "Oak Park Commons" });
    render(
      <StrictMode>
        <FinalReviewScreen />
      </StrictMode>,
    );
    expect(replace).not.toHaveBeenCalled();
  });

  it("does not mark a stored draft as read, which would let it be overwritten", () => {
    writeAnonymousCreateFlowState({ title: "Oak Park Commons" });
    window.localStorage.setItem(
      "create-flow-anonymous-rev",
      String(Date.now() + 60_000),
    );
    render(<FinalReviewScreen />);
    expect(isStoredAnonymousDraftNewer()).toBe(true);
  });

  it("leaves Edit your Rule alone, which loads its own Rule", () => {
    render(<FinalReviewScreen variant="editPublished" />);
    expect(replace).not.toHaveBeenCalled();
  });
});
