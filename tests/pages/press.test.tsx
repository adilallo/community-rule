import { afterEach, describe, expect, test, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders as render } from "../utils/test-utils";
import LegalDocumentPage from "../../app/(marketing)/_components/LegalDocumentPage";
import { generateMetadata } from "../../app/(marketing)/press/page";
import { legalPathForSlug } from "../../lib/legalSyntheticPost";
import messages from "../../messages/en/index";

vi.mock("../../lib/requestSiteOrigin", () => ({
  getRequestSiteOrigin: async () => "https://communityrule.info",
}));

vi.mock("../../app/components/sections/ContentBanner", () => ({
  default: ({ post, variant, updatedLabel }) => (
    <section data-testid="content-banner" data-variant={variant}>
      <h1>{post.frontmatter.title}</h1>
      <p>{post.frontmatter.description}</p>
      {updatedLabel ? (
        <div>
          <span>{post.frontmatter.author}</span>
          <span>{updatedLabel}</span>
        </div>
      ) : null}
    </section>
  ),
}));

async function renderPressPage() {
  const page = messages.pages.press;
  const ui = await LegalDocumentPage({
    slug: "press",
    path: legalPathForSlug("press"),
    page,
  });
  return render(ui);
}

describe("press page", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test("holds embargoed press materials, a contact, and the story", async () => {
    await renderPressPage();
    const page = messages.pages.press;

    expect(screen.getByTestId("content-banner")).toHaveAttribute(
      "data-variant",
      "guide",
    );
    expect(
      screen.getByRole("heading", { level: 1, name: page.banner.title }),
    ).toBeInTheDocument();
    expect(screen.getByText(page.banner.description)).toBeInTheDocument();
    expect(
      screen.getByText(/when the embargo lifts/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Contact" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "The story" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Does CommunityRule use AI?" }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("link", { name: "medlab@colorado.edu" })[0],
    ).toHaveAttribute("href", "mailto:medlab@colorado.edu");
    expect(
      screen.getByRole("link", { name: "Email the press contact" }),
    ).toHaveAttribute("href", "mailto:medlab@colorado.edu");
    expect(screen.getByText(/CC BY-SA 4.0/)).toBeInTheDocument();
  });

  test("stays out of search until its words are approved", () => {
    expect(generateMetadata().robots).toEqual({ index: false, follow: false });
  });

  test("prints no embargo date anywhere, in the page or its description", () => {
    const words = JSON.stringify([messages.pages.press, messages.metadata.press]);

    expect(words).not.toMatch(/embargoed until/i);
    expect(words).not.toMatch(/6am/i);
    expect(words).not.toMatch(/16 February/);
    expect(words).not.toMatch(/embargo dates/i);
  });

  // 6am Mountain time on 18 February 2027 is 13:00 UTC.
  test.each(["2027-02-18T12:59:59Z", "2027-02-18T13:00:01Z"])(
    "a clock at %s does not lift the embargo",
    async (now) => {
      vi.useFakeTimers({ now: new Date(now), toFake: ["Date"] });
      await renderPressPage();

      expect(screen.getByText(/when the embargo lifts/)).toBeInTheDocument();
      expect(generateMetadata().robots).toEqual({
        index: false,
        follow: false,
      });
    },
  );
});
