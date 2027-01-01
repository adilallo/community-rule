import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, test, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { liveIn } from "../utils/liveIn";
import { renderWithProviders as render } from "../utils/test-utils";
import PrivacyPage from "../../app/(marketing)/privacy/page";
import LegalDocumentPage from "../../app/(marketing)/_components/LegalDocumentPage";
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
      <p>{updatedLabel}</p>
    </section>
  ),
}));

async function renderLegalPage(
  slug: "privacy" | "terms" | "cookies",
  page: (typeof messages.pages)[typeof slug],
) {
  const ui = await LegalDocumentPage({
    slug,
    path: legalPathForSlug(slug),
    page,
  });
  return render(ui);
}

describe("legal document pages", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  test("privacy copy says visits are counted as totals, without cookies", () => {
    const collect = messages.pages.privacy.sections.find(
      (section) => section.heading === "What we collect",
    );
    expect(collect?.paragraphs.join(" ")).toMatch(/We keep only these totals/);
    expect(JSON.stringify(messages.pages.privacy)).not.toMatch(/Umami/);
    expect(collect?.paragraphs.join(" ")).toMatch(/sets no cookies/);
  });

  test("privacy copy does not say stakeholder or wizard", () => {
    const text = JSON.stringify(messages.pages.privacy);
    expect(text).not.toMatch(/stakeholder/i);
    expect(text).not.toMatch(/wizard/i);
  });

  test("privacy page 404s while the flag is off", () => {
    const previous = process.env.ENABLE_PRIVACY_POLICY;
    const previousPublic = process.env.NEXT_PUBLIC_ENABLE_PRIVACY_POLICY;
    delete process.env.ENABLE_PRIVACY_POLICY;
    delete process.env.NEXT_PUBLIC_ENABLE_PRIVACY_POLICY;
    try {
      expect(() => PrivacyPage()).toThrow("NEXT_NOT_FOUND");
    } finally {
      if (previous === undefined) delete process.env.ENABLE_PRIVACY_POLICY;
      else process.env.ENABLE_PRIVACY_POLICY = previous;
      if (previousPublic === undefined) {
        delete process.env.NEXT_PUBLIC_ENABLE_PRIVACY_POLICY;
      } else {
        process.env.NEXT_PUBLIC_ENABLE_PRIVACY_POLICY = previousPublic;
      }
    }
  });

  test("privacy page covers hosting, recommendations, and campus privacy", async () => {
    await renderLegalPage("privacy", messages.pages.privacy);
    const page = messages.pages.privacy;

    expect(screen.getByTestId("content-banner")).toHaveAttribute(
      "data-variant",
      "guide",
    );
    expect(
      screen.getByRole("heading", { level: 1, name: page.banner.title }),
    ).toBeInTheDocument();
    expect(screen.getByText(page.banner.description)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "What we collect" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Where it is stored" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Recommendations" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Your account" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/servers MEDLab operates/)).toBeInTheDocument();
    expect(screen.getByText(/Amazon SES/)).toBeInTheDocument();
    expect(
      screen.getByText(/not an AI or machine-learning model/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Media Economies Design Lab" }),
    ).toHaveAttribute("href", "https://www.colorado.edu/lab/medlab/");
    expect(
      screen.getByRole("link", { name: "Privacy Statement" }),
    ).toHaveAttribute(
      "href",
      "https://www.colorado.edu/compliance/policies/privacy-statement",
    );
  });

  test("headings are 20, the text is 16 and links show the site's focus ring", async () => {
    await renderLegalPage("privacy", messages.pages.privacy);

    const heading = screen.getByRole("heading", { name: "What we collect" });
    expect(heading).toHaveClass("text-x-small-heading");
    expect(heading.closest(".text-medium-paragraph")).not.toBeNull();
    for (const link of screen.getAllByRole("link")) {
      expect(link).toHaveClass(
        "focus-visible:shadow-[var(--shadow-focus-invert)]",
      );
    }
  });

  test("terms page opens with what each side can expect and no licensing claim", async () => {
    const user = userEvent.setup();
    await renderLegalPage("terms", messages.pages.terms);
    const page = messages.pages.terms;

    expect(
      screen.getByRole("heading", { level: 1, name: page.banner.title }),
    ).toBeInTheDocument();
    expect(page.banner.title).toBe("Terms of service");
    expect(
      screen.getByText(
        "What you can expect from CommunityRule and what we ask of you.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/for counsel|not in force/i)).toBeNull();
    expect(page.intro.join(" ")).not.toMatch(/CC BY-SA/i);
    expect(page.intro.join(" ")).not.toMatch(/licensed/i);
    expect(page.sections).toEqual([]);
    expect(
      screen.queryByRole("heading", { name: "Licenses" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Templates API" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText(/every Rule starts private/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Ask an organizer" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Ask an organizer" }),
    ).toBeInTheDocument();
  });

  test("cookies settings page explains there are no optional cookies", async () => {
    await renderLegalPage("cookies", messages.pages.cookies);
    const page = messages.pages.cookies;

    expect(
      screen.getByRole("heading", { level: 1, name: page.banner.title }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "The session cookie" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "The claim cookie" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /There are no advertising or analytics cookies to turn off/,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/cr_session/)).toBeInTheDocument();
    expect(screen.getByText(/cr_rule_claim/)).toBeInTheDocument();
    expect(JSON.stringify(page)).not.toMatch(/magic link/i);
  });

  test("cookies page says what the claim cookie is for and when it goes", async () => {
    await renderLegalPage("cookies", messages.pages.cookies);
    expect(
      screen.getByText(
        "Set when you finish a Rule without logging in. It also lets Home show you the Rule you finished, so you can open it again. It is httpOnly and lasts up to 30 days. Logging out or deleting your account clears it. Clearing this site’s cookies means you cannot attach that guest-finished Rule to an account from this browser.",
      ),
    ).toBeInTheDocument();
  });

  test("cookies page and the privacy facts name every cookie the code sets", () => {
    const names = readdirSync("lib/server", {
      recursive: true,
      encoding: "utf8",
    })
      .filter((file) => file.endsWith(".ts"))
      .flatMap((file) => [
        ...readFileSync(join("lib/server", file), "utf8").matchAll(
          /\w*COOKIE(?:_NAME)?\s*=\s*"([^"]+)"/g,
        ),
      ])
      .map((match) => match[1]);
    expect(names).toContain("cr_session");
    expect(names.length).toBeGreaterThanOrEqual(5);
    const page = JSON.stringify(messages.pages.cookies);
    const facts = readFileSync("docs/privacy-policy-facts.md", "utf8");
    for (const name of names) {
      expect(page).toContain(name);
      expect(facts).toContain(`\`${name}\``);
    }
    expect(page).not.toContain("workshop_signup_draft");
  });

  test("cookies page points at the privacy policy only while it is published", async () => {
    vi.stubEnv("ENABLE_PRIVACY_POLICY", "");
    const off = await renderLegalPage("cookies", messages.pages.cookies);
    expect(screen.queryByText(/Privacy Policy/)).not.toBeInTheDocument();
    off.unmount();

    vi.stubEnv("ENABLE_PRIVACY_POLICY", "true");
    await renderLegalPage("cookies", messages.pages.cookies);
    expect(
      screen.getByRole("link", { name: "Privacy Policy" }),
    ).toHaveAttribute("href", "/privacy");
  });

  test.each([
    "UTC",
    "Pacific/Kiritimati",
    "Pacific/Pago_Pago",
    "America/Denver",
  ])(
    "terms page shows the day it went live, on a server in %s",
    async (zone) => {
      liveIn(zone);
      vi.stubEnv("TERMS_LIVE_DATE", "2027-02-18");
      const { container } = await renderLegalPage(
        "terms",
        messages.pages.terms,
      );
      expect(
        screen.getByText("Last updated February 18, 2027."),
      ).toBeInTheDocument();
      expect(
        JSON.parse(container.querySelector("script")?.textContent ?? "{}")
          .dateModified,
      ).toBe("2027-02-18");
    },
  );

  test.each(["", "soon", "2027-02-30"])(
    "terms page shows no day when its date setting is '%s'",
    async (value) => {
      vi.stubEnv("TERMS_LIVE_DATE", value);
      const { container } = await renderLegalPage(
        "terms",
        messages.pages.terms,
      );
      expect(screen.queryByText(/Last updated/)).not.toBeInTheDocument();
      expect(container.querySelector("script")?.textContent).not.toContain(
        "dateModified",
      );
    },
  );

  test("cookies page keeps the day it was last changed", async () => {
    await renderLegalPage("cookies", messages.pages.cookies);
    expect(screen.getByText(/^Last updated \w+ \d+, \d{4}\.$/)).toBeVisible();
  });
});
