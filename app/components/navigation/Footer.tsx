"use client";

import { memo } from "react";
import { useEnabledPages } from "../../contexts/EnabledPagesContext";
import { useTranslation } from "../../contexts/MessagesContext";
import Link from "next/link";
import Logo from "../asset/Logo";
import Divider from "../utility/Divider";
import { getAssetPath, ASSETS } from "../../../lib/assetUtils";
import { PRODUCTION_SITE_ORIGIN } from "../../../lib/siteMetadata";

const PRIMARY_LINKS = [
  { href: "/templates", labelKey: "navigation.templates" },
  { href: "/workshops", labelKey: "navigation.workshops" },
  { href: "/learn", labelKey: "navigation.learn" },
  { href: "/about", labelKey: "navigation.about" },
  { href: "/kit", labelKey: "navigation.kit" },
] as const;

/**
 * Figma: "Navigation / Footer" (18411-62917).
 * Tiers: smallest viewports (below `md`), `md` through `lg`, `lg` and up.
 * Matches `--breakpoint-md: 640px`, `--breakpoint-lg: 1024px` in `app/tailwind.css`.
 */
const Footer = memo(({
  siteOrigin = PRODUCTION_SITE_ORIGIN,
}: {
  siteOrigin?: string;
}) => {
  const enabledPages = useEnabledPages();
  const t = useTranslation("footer");
  const tChrome = useTranslation("controlsChrome");

  const linkFocusClass =
    "touch-manipulation [-webkit-tap-highlight-color:transparent] hover:opacity-80 active:opacity-60 outline-none rounded-[var(--radius-200)] focus-visible:shadow-[var(--shadow-focus-default)] transition-opacity duration-150 ease-out";

  const bodyTextClass =
    "text-[var(--color-content-default-primary)] text-medium-label lg:text-x-large-label";

  /** Figma 18411:62925 (1024+): org name is one line, `w-full whitespace-nowrap`. */
  const orgNameClass = `${bodyTextClass} lg:whitespace-nowrap`;

  const primaryLinkClass = `inline-flex w-fit max-w-full shrink-0 whitespace-nowrap self-start md:ml-auto md:self-end text-left md:text-right md:justify-end text-[var(--color-content-default-primary)] text-medium-label ${linkFocusClass} p-3 -m-3 cursor-pointer md:p-2 md:-m-2 lg:text-x-large-label`;

  const legalLinkClass = `inline-flex w-fit max-w-full whitespace-nowrap text-[var(--color-content-default-primary)] text-small-paragraph ${linkFocusClass} p-2 -m-2 cursor-pointer md:px-0 md:py-1 md:mx-0 md:text-x-small-paragraph lg:text-small-paragraph`;

  // Schema markup for organization information
  const schemaData = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: t("organization.name"),
    email: t("organization.email"),
    url: siteOrigin,
    sameAs: [
      t("social.bluesky.url"),
      t("social.gitea.url"),
      t("social.mastodon.url"),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaData) }}
      />
      <footer className="bg-[var(--color-surface-default-primary)] w-full">
        <div
          className="page-container flex flex-col
          gap-[var(--space-1000)]
          py-[var(--space-1000)]
          md:gap-[var(--space-600)]
          md:py-[var(--space-600)]
          lg:gap-[var(--space-1500)]
          lg:py-[var(--space-2400)]"
        >
          <div
            className="flex w-full flex-col
            gap-[var(--space-800)]
            md:gap-[var(--space-1200)]
            lg:gap-[var(--space-1500)]"
          >
            <Logo size="footer" wordmark />

            <div
              className="flex w-full flex-col
              gap-[var(--space-1200)]
              md:grid md:grid-cols-12 md:items-baseline md:gap-x-[var(--space-600)]"
            >
              <div
                className="flex min-w-0 flex-col
                gap-[var(--space-1200)]
                md:col-span-5
                lg:gap-[var(--space-1800)]"
              >
                <div
                  className="flex flex-col
                  gap-[var(--space-400)]"
                >
                  <div className={orgNameClass}>{t("organization.name")}</div>
                  <a
                    href={`mailto:${t("organization.email")}`}
                    className={`inline-flex w-fit max-w-full ${bodyTextClass} ${linkFocusClass} p-2 -m-2 cursor-pointer`}
                  >
                    {t("organization.email")}
                  </a>
                </div>

                <div
                  className="flex flex-col
                  gap-[var(--space-400)]"
                >
                  <a
                    href={t("social.bluesky.url")}
                    className={`group inline-flex w-fit max-w-full items-center gap-[var(--space-150)] ${linkFocusClass} p-2 -m-2 cursor-pointer`}
                    aria-label={t("social.bluesky.ariaLabel")}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- social logo */}
                    <img
                      src={getAssetPath(ASSETS.BLUESKY_LOGO)}
                      alt=""
                      width={24}
                      height={22}
                      className="h-[21px] w-[24px] flex-shrink-0 transition-transform group-hover:scale-110"
                    />
                    <div className={bodyTextClass}>{t("social.bluesky.label")}</div>
                  </a>
                  <a
                    href={t("social.gitea.url")}
                    className={`group inline-flex w-fit max-w-full items-center gap-[var(--space-150)] ${linkFocusClass} p-2 -m-2 cursor-pointer`}
                    aria-label={t("social.gitea.ariaLabel")}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- social icon */}
                    <img
                      src={getAssetPath(ASSETS.GITEA_ICON)}
                      alt=""
                      width={22}
                      height={22}
                      className="h-5 w-[22px] flex-shrink-0 grayscale transition-transform group-hover:scale-110"
                    />
                    <div className={bodyTextClass}>{t("social.gitea.label")}</div>
                  </a>
                  <a
                    href={t("social.mastodon.url")}
                    className={`group inline-flex w-fit max-w-full items-center gap-[var(--space-150)] ${linkFocusClass} p-2 -m-2 cursor-pointer`}
                    aria-label={t("social.mastodon.ariaLabel")}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- social icon */}
                    <img
                      src={getAssetPath(ASSETS.MASTODON_LOGO)}
                      alt=""
                      width={22}
                      height={22}
                      className="h-5 w-[22px] flex-shrink-0 grayscale transition-transform group-hover:scale-110"
                    />
                    <div className={bodyTextClass}>{t("social.mastodon.label")}</div>
                  </a>
                </div>
              </div>

              <p className="text-medium-paragraph text-[var(--color-content-default-primary)] md:col-span-4 md:text-small-paragraph lg:text-large-paragraph">
                {t("changed.question")}{" "}
                <Link
                  href={t("changed.href")}
                  className={`${linkFocusClass} underline decoration-solid [text-decoration-skip-ink:none]`}
                >
                  {t("changed.link")}
                </Link>
              </p>

              <nav
                aria-label={tChrome("footerAriaLabel")}
                className="flex w-full max-w-full flex-col
                items-start
                gap-[var(--space-600)]
                md:col-span-3 md:ml-auto md:w-auto md:items-end md:text-right
                md:gap-[var(--space-500)]"
              >
                {PRIMARY_LINKS.filter(
                  ({ href }) => href !== "/kit" || enabledPages.kit,
                ).map(({ href, labelKey }) => (
                  <Link key={href} href={href} className={primaryLinkClass}>
                    {t(labelKey)}
                  </Link>
                ))}
              </nav>
            </div>

            <p className="text-small-paragraph text-[var(--color-content-default-secondary)] md:text-x-small-paragraph lg:text-small-paragraph">
              {t("privacyLine")}
            </p>
          </div>

          <Divider />

          <div
            className="flex w-full flex-col
            gap-[var(--space-800)]
            text-[var(--color-content-default-primary)]
            md:gap-[var(--space-300)]
            md:text-x-small-paragraph
            lg:flex-row lg:items-baseline lg:justify-between lg:gap-[var(--space-800)]
            lg:text-small-paragraph"
          >
            <p
              className="w-full text-small-paragraph
              text-[var(--color-content-default-secondary)]
              md:text-x-small-paragraph
              lg:w-auto lg:whitespace-nowrap
              lg:text-small-paragraph"
            >
              <a
                href={t("license.href")}
                rel="license"
                className={`${linkFocusClass} p-2 -m-2 cursor-pointer`}
              >
                {t("license.label")}
              </a>
            </p>
            <div
              className="flex w-full min-w-0 flex-wrap items-baseline
              gap-x-[var(--space-600)] gap-y-[28px]
              text-small-paragraph
              text-[var(--color-content-default-primary)]
              md:gap-x-[var(--space-800)] md:gap-y-0
              md:text-x-small-paragraph
              lg:w-auto lg:justify-end
              lg:text-small-paragraph"
            >
              {enabledPages.privacy ? (
                <Link href={t("legal.privacyPolicyHref")} className={legalLinkClass}>
                  {t("legal.privacyPolicy")}
                </Link>
              ) : null}
              {enabledPages.terms ? (
                <Link href={t("legal.termsOfServiceHref")} className={legalLinkClass}>
                  {t("legal.termsOfService")}
                </Link>
              ) : null}
              <Link href={t("legal.cookiesHref")} className={legalLinkClass}>
                {t("legal.cookies")}
              </Link>
              {enabledPages.press ? (
                <Link href={t("legal.pressHref")} className={legalLinkClass}>
                  {t("legal.press")}
                </Link>
              ) : null}
              <Link href={t("legal.siteMapHref")} className={legalLinkClass}>
                {t("legal.siteMap")}
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
});

Footer.displayName = "Footer";

export default Footer;
