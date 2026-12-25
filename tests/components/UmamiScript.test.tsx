import { render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import UmamiScript from "../../app/_components/UmamiScript";

const PROPS = {
  src: "https://analytics.example.com/script.js",
  "data-website-id": "site-1",
  publicPaths: ["/", "/learn"],
};

const trackers = () =>
  document.querySelectorAll<HTMLScriptElement>(`script[src="${PROPS.src}"]`);

afterEach(() => trackers().forEach((script) => script.remove()));

describe("UmamiScript", () => {
  it("adds the tracker with a filter that is already in place", () => {
    render(<UmamiScript {...PROPS} />);

    const [script] = trackers();
    expect(script.dataset).toMatchObject({
      websiteId: "site-1",
      doNotTrack: "true",
      excludeSearch: "true",
      excludeHash: "true",
    });

    const filter = (window as unknown as Record<string, unknown>)[
      script.dataset.beforeSend ?? ""
    ] as (_type: string, _payload: object) => unknown;
    expect(
      filter("event", {
        url: "https://example.org/r/k7f2-9qxm",
        title: "Invented Fern Circle’s Rule",
        referrer: "https://example.org/learn",
      }),
    ).toMatchObject({
      url: "https://example.org/r/",
      title: "/r/",
      referrer: "https://example.org/learn",
    });
  });

  it("adds the tracker once", () => {
    const { rerender, unmount } = render(<UmamiScript {...PROPS} />);
    rerender(<UmamiScript {...PROPS} publicPaths={["/"]} />);
    unmount();
    render(<UmamiScript {...PROPS} />);
    expect(trackers()).toHaveLength(1);
  });
});
