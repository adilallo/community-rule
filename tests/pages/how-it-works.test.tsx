import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import {
  fireEvent,
  renderWithProviders as render,
  screen,
  within,
} from "../utils/test-utils";
import HowItWorksPage, {
  generateMetadata,
} from "../../app/(marketing)/how-it-works/page";
import HashScroll from "../../app/(marketing)/_components/HashScroll";
import type RelatedArticles from "../../app/components/sections/RelatedArticles";
import { TEAM_RULE_SECTIONS, TEAM_RULE_TITLE } from "../../lib/create/teamRule";
import messages from "../../messages/en/index";

vi.mock("next/dynamic", () => ({
  default: () => (props: ComponentProps<typeof RelatedArticles>) => (
    <section>
      <h2>{props.heading}</h2>
      {props.relatedPosts.map(({ slug, frontmatter }) => (
        <p key={slug}>{`${frontmatter.title}: ${frontmatter.description}`}</p>
      ))}
    </section>
  ),
}));
vi.mock("../../lib/requestSiteOrigin", () => ({
  getRequestSiteOrigin: async () => "https://communityrule.info",
}));
const TITLE = "How your community writes its Rule";
const SIX = "Settle six things before you start";
const STUCK = "When your community gets stuck";

async function renderPage() {
  return render(
    <>
      {await HowItWorksPage()}
      <HashScroll />
    </>,
  );
}

function sectionOf(title: string): HTMLElement {
  const section = screen
    .getByRole("heading", { name: title })
    .closest("section");
  expect(section).not.toBeNull();
  return section as HTMLElement;
}

/** Every sentence in the page's messages, leaving out links, picture names, notes and the words for a held-back kit. */
function words(value: unknown, key = ""): string[] {
  if (
    [
      "_comment",
      "slug",
      "href",
      "alt",
      "relatedSlugs",
      "leadWithoutKit",
    ].includes(key)
  )
    return [];
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap((item) => words(item, key));
  return Object.entries(value as object).flatMap(([k, v]) => words(v, k));
}

describe("HowItWorksPage", () => {
  beforeEach(() => {
    window.location.hash = "";
    Element.prototype.scrollIntoView = vi.fn();
  });

  it("has its parts in order, with 1, 2 and 3 inside their headings", async () => {
    await renderPage();
    const order = [
      /^1\W*Sketch it$/,
      /^2\W*Talk it through$/,
      /^3\W*Agree on it$/,
      /^A Rule costs five short/,
      new RegExp(`^${SIX}$`),
      new RegExp(`^${STUCK}$`),
      /^Related articles$/,
      new RegExp(`^${messages.pages.home.askOrganizer.title}`),
    ];
    const names = screen
      .getAllByRole("heading", { level: 2 })
      .map((heading) => heading.textContent?.trim() ?? "");
    const places = order.map((name) => names.findIndex((n) => name.test(n)));
    expect(places).not.toContain(-1);
    expect(places).toEqual([...places].sort((a, b) => a - b));
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("draws the path as one list of seven", async () => {
    await renderPage();
    const sevens = screen
      .getAllByRole("list")
      .filter((list) => list.children.length === 7);
    expect(sevens).toHaveLength(1);
    const colors = [...sevens[0].children].map(
      (tile) => tile.lastElementChild?.className ?? "",
    );
    expect(
      sevens[0].children[0].querySelector("rect[stroke-dasharray]"),
    ).not.toBeNull();
    [
      "",
      "surface-invert-brand-secondary",
      "surface-invert-brand-teal",
      "surface-invert-brand-lavender",
      "surface-invert-brand-red",
      "surface-invert-brand-kiwi",
      "surface-invert-brand-primary",
    ].forEach((color, index) => expect(colors[index]).toContain(color));
  });

  it("fills one sheet of paper over the four steps, each with one sentence of alt text", async () => {
    await renderPage();
    const sheets = within(sectionOf("1 Sketch it"))
      .getAllByRole("img")
      .filter((img) => img.getAttribute("aria-label"));
    expect(sheets).toHaveLength(4);
    for (const sheet of sheets) {
      expect(sheet.getAttribute("aria-label")).toMatch(/^[^.?!]+\.$/);
      expect(sheet.closest("a, button")).toBeNull();
      expect(sheet.querySelector("a, button, [tabindex]")).toBeNull();
    }
    const { values, questions } = messages.pages.howItWorks.sketch.sheet;
    const holds = (words: string[]) =>
      sheets.map((sheet) =>
        words.every((word) => sheet.textContent?.includes(word)),
      );
    expect(holds(["CommunityRule", "Creative Team"])).toEqual([
      true,
      true,
      true,
      true,
    ]);
    expect(holds(values)).toEqual([false, true, true, true]);
    expect(holds(questions.map(({ question }) => question))).toEqual([
      false,
      false,
      true,
      true,
    ]);
    expect(holds(questions.map(({ answer }) => answer))).toEqual([
      false,
      false,
      false,
      true,
    ]);
  });

  it("writes the team's own name and values on the sheet", () => {
    const { name, values } = messages.pages.howItWorks.sketch.sheet;
    expect(name.join(" ")).toBe(TEAM_RULE_TITLE);
    expect(values).toEqual(
      TEAM_RULE_SECTIONS[0].entries.map(({ title }) => title),
    );
  });

  it("opens the first of the six rows only, and opens others from the keyboard", async () => {
    await renderPage();
    const rows = within(sectionOf(SIX)).getAllByRole("button");
    expect(rows.map((row) => row.getAttribute("aria-expanded"))).toEqual([
      "true",
      "false",
      "false",
      "false",
      "false",
      "false",
    ]);
    rows[1].focus();
    await userEvent.setup().keyboard("{Enter}");
    expect(rows[1]).toHaveAttribute("aria-expanded", "true");
  });

  it("starts with all six rows closed under When your community gets stuck", async () => {
    await renderPage();
    const rows = within(sectionOf(STUCK)).getAllByRole("button");
    expect(rows.map((row) => row.getAttribute("aria-expanded"))).toEqual(
      Array(6).fill("false"),
    );
  });

  it("sends each link where the ticket says", async () => {
    await renderPage();
    for (const link of screen.getAllByRole("link", { name: "Create rule" })) {
      expect(link).toHaveAttribute("href", "/create/informational");
    }
    for (const link of screen.getAllByRole("link", { name: /^Get the kit/ })) {
      expect(link).toHaveAttribute("href", "/kit");
    }
    const article = screen.getAllByRole("link", { name: "The Smallest Room" });
    expect(article).toHaveLength(2);
    for (const link of article) {
      expect(link).toHaveAttribute("href", "/blog/resolving-active-conflicts");
    }
  });

  it("jumps to the six things and moves focus to the heading", async () => {
    await renderPage();
    await userEvent
      .setup()
      .click(screen.getByRole("link", { name: "Six things to settle first" }));
    await vi.waitFor(() =>
      expect(screen.getByRole("heading", { name: SIX })).toHaveFocus(),
    );
  });

  it("opens the Ask an organizer form from Tell us how yours went", async () => {
    await renderPage();
    await userEvent
      .setup()
      .click(screen.getByText(/^Tell us how yours went\.?$/));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });

  it("shows every word in its messages once the rows are open", async () => {
    const { container } = await renderPage();
    for (const row of screen.getAllByRole("button", { expanded: false })) {
      fireEvent.click(row);
    }
    for (const text of words(messages.pages.howItWorks)) {
      expect(container).toHaveTextContent(text);
    }
  });

  it("names and describes related articles the way Learn does", async () => {
    await renderPage();
    const { articleTitles, articleSummaries } = messages.pages.learn as {
      articleTitles: Record<string, string>;
      articleSummaries: Record<string, string>;
    };
    for (const slug of messages.pages.howItWorks.relatedSlugs) {
      expect(
        screen.getByText(`${articleTitles[slug]}: ${articleSummaries[slug]}`),
      ).toBeInTheDocument();
    }
  });

  it("is titled the same in the browser tab and on its Learn card", () => {
    const { title, openGraph, twitter } = generateMetadata();
    const shown = `${TITLE} | CommunityRule`;
    expect(title).toEqual({ absolute: shown });
    expect(openGraph?.title).toBe(shown);
    expect(twitter?.title).toBe(shown);
    expect(messages.pages.learn.guideCard.title).toBe(TITLE);
  });
});
