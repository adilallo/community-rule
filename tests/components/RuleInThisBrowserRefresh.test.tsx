import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render } from "@testing-library/react";
import { RuleInThisBrowserRefresh } from "../../app/(marketing)/_components/RuleInThisBrowserRefresh";
import { CREATE_FLOW_LAST_PUBLISHED_KEY } from "../../lib/create/lastPublishedRule";
import { testRouter } from "../mocks/navigation";

let answers = 0;
const newAnswer = () => `answer-${(answers += 1)}`;

function open(answerId: string, isShown: boolean) {
  return render(
    <StrictMode>
      <RuleInThisBrowserRefresh answerId={answerId} isShown={isShown} />
    </StrictMode>,
  );
}

function finishARule() {
  sessionStorage.setItem(
    CREATE_FLOW_LAST_PUBLISHED_KEY,
    JSON.stringify({ id: "r1", title: "Oak Street Garden", document: {} }),
  );
}

const showPage = (persisted: boolean) =>
  fireEvent(window, Object.assign(new Event("pageshow"), { persisted }));

beforeEach(() => testRouter.refresh.mockClear());
afterEach(() => {
  sessionStorage.clear();
  vi.restoreAllMocks();
});

describe("a kept copy of Home", () => {
  it("is asked for again when it shows a Rule, and a new one is not", () => {
    const answer = newAnswer();
    const first = open(answer, true);
    expect(testRouter.refresh).not.toHaveBeenCalled();
    first.rerender(<RuleInThisBrowserRefresh answerId={newAnswer()} isShown />);
    first.unmount();
    expect(testRouter.refresh).not.toHaveBeenCalled();
    open(answer, true);
    expect(testRouter.refresh).toHaveBeenCalledTimes(1);
  });

  it("is asked for again after a Rule was finished in this tab", () => {
    const answer = newAnswer();
    open(answer, false).unmount();
    finishARule();
    open(answer, false);
    expect(testRouter.refresh).toHaveBeenCalledTimes(1);
  });

  it("stays for everybody else", () => {
    const answer = newAnswer();
    open(answer, false).unmount();
    open(answer, false);
    showPage(true);
    fireEvent(document, new Event("visibilitychange"));
    expect(testRouter.refresh).not.toHaveBeenCalled();
  });

  it("is asked for again when the browser brings the page back", () => {
    open(newAnswer(), true);
    showPage(false);
    expect(testRouter.refresh).not.toHaveBeenCalled();
    showPage(true);
    expect(testRouter.refresh).toHaveBeenCalledTimes(1);
  });

  it("is asked for again when someone returns to the tab, not when they leave it", () => {
    const shown = open(newAnswer(), true);
    const visibility = vi.spyOn(document, "visibilityState", "get");
    visibility.mockReturnValue("hidden");
    fireEvent(document, new Event("visibilitychange"));
    expect(testRouter.refresh).not.toHaveBeenCalled();
    visibility.mockReturnValue("visible");
    fireEvent(document, new Event("visibilitychange"));
    expect(testRouter.refresh).toHaveBeenCalledTimes(1);
    shown.unmount();
    fireEvent(document, new Event("visibilitychange"));
    expect(testRouter.refresh).toHaveBeenCalledTimes(1);
  });
});
