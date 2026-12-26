import React from "react";
import { renderWithProviders as render, screen, within } from "../utils/test-utils";
import { afterEach, describe, it, expect, vi } from "vitest";
import Footer from "../../app/components/navigation/Footer";
import {
  componentTestSuite,
  ComponentTestSuiteConfig,
} from "../utils/componentTestSuite";

type FooterProps = React.ComponentProps<typeof Footer>;

const baseProps: FooterProps = {};

const config: ComponentTestSuiteConfig<FooterProps> = {
  component: Footer,
  name: "Footer",
  props: baseProps,
  primaryRole: "contentinfo",
  testCases: {
    renders: true,
    accessibility: true,
    keyboardNavigation: false, // Footer is not primarily keyboard navigable
    disabledState: false,
    errorState: false,
  },
};

componentTestSuite<FooterProps>(config);

describe("Footer (behavioral tests)", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("renders organization schema markup", () => {
    render(<Footer />);
    const script = document.querySelector('script[type="application/ld+json"]');
    expect(script).toBeInTheDocument();

    const schemaData = JSON.parse(script?.textContent || "{}");
    expect(schemaData["@type"]).toBe("Organization");
    expect(schemaData.name).toBe("Media Economies Design Lab");
  });

  it("renders organization name and contact", () => {
    render(<Footer />);
    expect(
      screen.getAllByText("Media Economies Design Lab").length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByRole("link", { name: "medlab@colorado.edu" }).length,
    ).toBeGreaterThan(0);
  });

  it("renders social media links", () => {
    render(<Footer />);
    expect(
      screen.getAllByRole("link", { name: "Follow us on Bluesky" }).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByRole("link", { name: "View source on Gitea" }).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByRole("link", { name: "Follow us on Mastodon" }).length,
    ).toBeGreaterThan(0);
  });

  it("lists its five pages in order", () => {
    render(<Footer />);
    const nav = screen.getByRole("navigation", { name: "Footer" });
    expect(
      within(nav)
        .getAllByRole("link")
        .map((link) => [link.textContent, link.getAttribute("href")]),
    ).toEqual([
      ["Templates", "/templates"],
      ["Workshops", "/workshops"],
      ["Learn", "/learn"],
      ["About", "/about"],
      ["The kit", "/kit"],
    ]);
  });

  it("asks for changed Rules after the contact details and before the links", () => {
    render(<Footer />);
    const changed = screen.getByRole("link", {
      name: "Tell an organizer what changed.",
    });
    expect(changed).toHaveAttribute("href", "/#ask-organizer");
    expect(changed.parentElement).toHaveTextContent(
      "Has your Rule changed how your community works? Tell an organizer what changed.",
    );
    const order = [
      screen.getByRole("link", { name: "Follow us on Mastodon" }),
      changed,
      screen.getByRole("link", { name: "Templates" }),
    ];
    for (const [index, element] of order.slice(1).entries()) {
      expect(
        order[index].compareDocumentPosition(element) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
  });

  it("renders navigation links with baseline width-fit focus targets", () => {
    render(<Footer />);
    const templates = screen.getByRole("link", { name: "Templates" });
    expect(templates).toHaveClass(
      "w-fit",
      "self-start",
      "text-left",
      "md:ml-auto",
      "md:self-end",
      "md:text-right",
      "md:justify-end",
    );
    expect(templates).not.toHaveClass("w-full");
    const nav = screen.getByRole("navigation", { name: "Footer" });
    expect(nav).toHaveClass(
      "items-start",
      "md:ml-auto",
      "md:w-auto",
      "md:items-end",
      "md:text-right",
    );
  });

  it("renders a CC BY-SA 4.0 license link instead of an all-rights-reserved notice", () => {
    render(<Footer />);
    const license = screen.getAllByRole("link", {
      name: "Content licensed under CC BY-SA 4.0",
    })[0];
    expect(license).toHaveAttribute(
      "href",
      "https://creativecommons.org/licenses/by-sa/4.0/",
    );
    expect(license).toHaveAttribute("rel", "license");
    expect(screen.queryByText(/all right reserved/i)).not.toBeInTheDocument();
  });

  it("says when a Rule stops being private, in plain text", () => {
    render(<Footer />);
    expect(
      screen
        .getByText(
          "Rules stay private until you turn on a link that anyone can open.",
        )
        .closest("a"),
    ).toBeNull();
  });

  it("renders legal links to privacy and terms pages", () => {
    render(<Footer />);
    expect(
      screen.getAllByRole("link", { name: "Privacy policy" })[0],
    ).toHaveAttribute("href", "/privacy");
    expect(
      screen.getAllByRole("link", { name: "Terms of service" })[0],
    ).toHaveAttribute("href", "/terms");
    expect(
      screen.queryByRole("link", { name: "Cookies Settings" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getAllByRole("link", { name: "Cookies" })[0],
    ).toHaveAttribute("href", "/cookies");
    expect(screen.getByRole("link", { name: "Press" })).toHaveAttribute(
      "href",
      "/press",
    );
    expect(screen.getByRole("link", { name: "Site map" })).toHaveAttribute(
      "href",
      "/site-map",
    );
  });

  it("lines the license up with the first row of links beside it", () => {
    render(<Footer />);
    const links = screen.getByRole("link", { name: "Site map" }).parentElement;
    expect(links).toHaveClass("flex-wrap", "items-baseline");
    expect(links?.parentElement).toHaveClass(
      "lg:flex-row",
      "lg:items-baseline",
    );
  });

  it("omits the privacy link when the policy is off", () => {
    vi.stubEnv("ENABLE_PRIVACY_POLICY", "");
    render(<Footer />);
    expect(
      screen.queryByRole("link", { name: "Privacy policy" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getAllByRole("link", { name: "Terms of service" })[0],
    ).toHaveAttribute("href", "/terms");
  });

  it("omits the terms, kit and press links while those pages are off", () => {
    for (const name of ["TERMS", "KIT", "PRESS"]) {
      vi.stubEnv(`ENABLE_${name}`, "");
    }
    render(<Footer />);
    for (const name of ["Terms of service", "The kit", "Press"]) {
      expect(screen.queryByRole("link", { name })).not.toBeInTheDocument();
    }
    for (const name of ["Privacy policy", "Cookies", "Site map", "About"]) {
      expect(screen.getByRole("link", { name })).toBeInTheDocument();
    }
  });
});
