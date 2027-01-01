import { StrictMode } from "react";
import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { pathname } = vi.hoisted(() => ({ pathname: { current: "/" } }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.current }));

import VisitCounter from "../../app/_components/VisitCounter";

const fetchMock = vi.fn();
const sent = () =>
  fetchMock.mock.calls.map(([, init]) => JSON.parse(String(init?.body)));

function open(path: string, view?: ReturnType<typeof render>) {
  pathname.current = path;
  if (!view) return render(<VisitCounter />);
  view.rerender(<VisitCounter />);
  return view;
}

function arrive({ from = "", type = "navigate" }) {
  vi.spyOn(document, "referrer", "get").mockReturnValue(from);
  vi.spyOn(performance, "getEntriesByType").mockReturnValue([
    { type } as PerformanceNavigationTiming,
  ]);
}

function signal(target: object, value: string | null) {
  Object.defineProperty(target, "doNotTrack", { value, configurable: true });
}

describe("VisitCounter", () => {
  beforeEach(() => {
    fetchMock.mockReset().mockResolvedValue(new Response(null));
    vi.stubGlobal("fetch", fetchMock);
    arrive({});
  });

  afterEach(() => {
    Reflect.deleteProperty(navigator, "doNotTrack");
    Reflect.deleteProperty(window, "doNotTrack");
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("sends each page once, without cookies or the full address", () => {
    const view = open("/");
    open("/", view);
    open("/learn", view);
    open("/", view);
    expect(sent()).toEqual([{ path: "/" }, { path: "/learn" }, { path: "/" }]);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/visits",
      expect.objectContaining({
        credentials: "omit",
        referrerPolicy: "no-referrer",
        keepalive: true,
      }),
    );
  });

  it("counts once when React runs effects twice", () => {
    pathname.current = "/learn";
    render(<VisitCounter />, { wrapper: StrictMode });
    expect(sent()).toEqual([{ path: "/learn" }]);
  });

  it.each([
    "/r/k7f2-9qxm",
    "/rules/cmf3rule0001",
    "/invite/confirm",
    "/create/read",
  ])("sends nothing from a page that shows a Rule: %s", (path) => {
    arrive({ from: "https://news.example.com/" });
    const view = open(path);
    expect(fetchMock).not.toHaveBeenCalled();
    open("/learn", view);
    expect(sent()).toEqual([{ path: "/learn" }]);
  });

  it("counts Review once when someone reads the whole Rule from it", () => {
    const view = open("/create/final-review");
    open("/create/read", view);
    open("/create/final-review", view);
    expect(sent()).toEqual([{ path: "/create/final-review" }]);
  });

  it.each([
    ["navigator", () => signal(navigator, "1")],
    ["navigator, in older Firefox", () => signal(navigator, "yes")],
    ["window, in older Safari", () => signal(window, "1")],
  ])("sends nothing when asked not to track: %s", (_name, ask) => {
    ask();
    open("/");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(["0", "unspecified", null])(
    "sends when the signal is %s",
    (value) => {
      signal(navigator, value);
      open("/");
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it("sends only the name of the previous website, with the first page", () => {
    arrive({ from: "https://mail.example.com/inbox/fern?m=1" });
    const view = open("/");
    open("/learn", view);
    expect(sent()).toEqual([
      { path: "/", from: "mail.example.com" },
      { path: "/learn" },
    ]);
  });

  it.each([
    ["a reload", { from: "https://news.example.com/", type: "reload" }],
    ["back", { from: "https://news.example.com/", type: "back_forward" }],
    ["our own page", { from: `${location.origin}/r/k7f2-9qxm` }],
    ["an app", { from: "android-app://com.example" }],
  ])("sends no previous website after %s", (_name, visit) => {
    arrive(visit);
    open("/");
    expect(sent()).toEqual([{ path: "/" }]);
  });

  it("stays quiet when the request fails", async () => {
    fetchMock.mockRejectedValue(new Error("offline"));
    open("/");
    await Promise.resolve();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
