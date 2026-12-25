import "@testing-library/jest-dom/vitest";
import { Suspense, type ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, renderWithProviders as render } from "../utils/test-utils";
import LegalDocumentPage from "../../app/(marketing)/_components/LegalDocumentPage";
import AboutPage from "../../app/(marketing)/about/page";
import CookiesPage from "../../app/(marketing)/cookies/page";
import HowItWorksPage from "../../app/(marketing)/how-it-works/page";
import KitPage, {
  generateMetadata as kitMetadata,
} from "../../app/(marketing)/kit/page";
import LearnPage from "../../app/(marketing)/learn/page";
import PressPage, {
  generateMetadata as pressMetadata,
} from "../../app/(marketing)/press/page";
import PrivacyPage, {
  generateMetadata as privacyMetadata,
} from "../../app/(marketing)/privacy/page";
import SiteMapPage from "../../app/(marketing)/site-map/page";
import TermsPage, {
  generateMetadata as termsMetadata,
} from "../../app/(marketing)/terms/page";
import WorkshopsPage from "../../app/(marketing)/workshops/page";
import { InformationalScreen } from "../../app/(app)/create/screens/informational/InformationalScreen";
import LoginForm from "../../app/components/modals/Login/LoginForm";
import Footer from "../../app/components/navigation/Footer";
import messages from "../../messages/en/index";

vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("../../lib/requestSiteOrigin", () => ({
  getRequestSiteOrigin: async () => "https://communityrule.info",
}));

const SETTINGS = [
  "ENABLE_PRIVACY_POLICY",
  "ENABLE_TERMS",
  "ENABLE_KIT",
  "ENABLE_PRESS",
];
const HELD_BACK =
  /(?:^|communityrule\.info)\/(privacy|terms|kit|press)(?=$|[#?])/;

/** Every place that names a held-back page, and the ones it names while all are on. */
const PLACES: Array<
  [
    name: string,
    draw: () => ReactElement | Promise<ReactElement>,
    names: string[],
  ]
> = [
  ["the footer", () => <Footer />, ["kit", "press", "privacy", "terms"]],
  ["the site map", () => SiteMapPage(), ["kit", "press", "privacy", "terms"]],
  [
    "the login form",
    () => (
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    ),
    ["privacy", "terms"],
  ],
  [
    "the cookies page",
    () => LegalDocumentPage(CookiesPage().props),
    ["privacy"],
  ],
  ["How it works", HowItWorksPage, ["kit"]],
  ["Learn", async () => LearnPage(), ["kit"]],
  ["About", async () => AboutPage(), ["kit"]],
  [
    "Workshops",
    () => WorkshopsPage({ searchParams: Promise.resolve({}) }),
    ["kit"],
  ],
  [
    "Workshops after sending",
    () => WorkshopsPage({ searchParams: Promise.resolve({ signup: "sent" }) }),
    ["kit"],
  ],
  ["the first page of Create rule", () => <InformationalScreen />, ["kit"]],
];

function switchAll(value: string) {
  for (const setting of SETTINGS) vi.stubEnv(setting, value);
}

/** Held-back pages in a link or the structured data, and the kit in any sentence. */
function namedPages(container: HTMLElement): string[] {
  const addresses = [
    ...Array.from(container.querySelectorAll("a[href]"), (link) =>
      link.getAttribute("href"),
    ),
    ...Array.from(
      container.querySelectorAll('script[type="application/ld+json"]'),
      (script) =>
        script.textContent?.match(/"[^"]*"/g)?.map((s) => s.slice(1, -1)),
    ).flat(),
  ];
  const kitWord = /\bkit\b/i.test(container.textContent ?? "") ? ["kit"] : [];
  return [
    ...new Set([
      ...addresses.flatMap((address) => address?.match(HELD_BACK)?.[1] ?? []),
      ...kitWord,
    ]),
  ].sort();
}

async function draw(place: (typeof PLACES)[number][1]) {
  const page = render(await place());
  if (place === HowItWorksPage) {
    await page.findByRole("heading", {
      name: messages.pages.howItWorks.relatedArticles.title,
    });
  }
  return page.container;
}

beforeEach(() => switchAll(""));
afterEach(() => vi.unstubAllEnvs());

describe("pages held back", () => {
  it.each([
    ["/privacy", PrivacyPage, privacyMetadata, "ENABLE_PRIVACY_POLICY"],
    ["/terms", TermsPage, termsMetadata, "ENABLE_TERMS"],
    ["/kit", KitPage, kitMetadata, "ENABLE_KIT"],
    ["/press", PressPage, pressMetadata, "ENABLE_PRESS"],
  ])(
    "%s is not found until its own switch is on",
    async (_path, page, metadata, setting) => {
      switchAll("true");
      vi.stubEnv(setting, "");
      await expect((async () => page())()).rejects.toThrow("NEXT_NOT_FOUND");
      expect(() => metadata()).toThrow("NEXT_NOT_FOUND");

      switchAll("");
      vi.stubEnv(setting, "true");
      await expect((async () => page())()).resolves.toBeDefined();
      expect(metadata()).toBeDefined();
    },
  );

  it.each(PLACES)(
    "%s names them only while they are on",
    async (_name, place, names) => {
      expect(namedPages(await draw(place))).toEqual([]);

      cleanup();
      switchAll("true");
      expect(namedPages(await draw(place))).toEqual(names);
    },
  );
});
