/**
 * Figma: "Site map / 1024-1440" (26166:457227)
 * https://www.figma.com/design/agv0VBLiBlcnSAaiAORgPR/Community-Rule-System?node-id=26166-457227
 */
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import PrefetchAfterLoad from "../../components/navigation/PrefetchAfterLoad";
import PrefetchOnReachLink from "../../components/navigation/PrefetchOnReachLink";
import messages from "../../../messages/en/index";
import { getAssetPath, pageBannerArtPath } from "../../../lib/assetUtils";
import { enabledPages } from "../../../lib/pageSwitches";
import { buildSiteMapGroups } from "../../../lib/siteMapGroups";
import { routeMetadata } from "../../../lib/siteMetadata";

export const metadata: Metadata = routeMetadata("/site-map", {
  title: messages.metadata.siteMap.title,
  description: messages.metadata.siteMap.description,
});

export default async function SiteMapPage() {
  // The page switches are read when the page is asked for, not at build time.
  await connection();
  const groups = buildSiteMapGroups(enabledPages());
  const firstOnReach = groups
    .flatMap(({ links }) => links)
    .find(({ prefetchOnReach }) => prefetchOnReach);

  return (
    <div
      data-figma-node="26166:457227"
      className="section-tint text-[var(--color-content-invert-primary)] [--section-surface:#f4f3f1]"
    >
      <header className="relative flex flex-col overflow-clip text-[var(--color-content-invert-brand-navy)] md:block md:min-h-[252px] lg:min-h-[196px]">
        <div
          aria-hidden
          className="pointer-events-none relative order-last aspect-[320/226] max-h-[300px] w-full md:absolute md:inset-0 md:aspect-auto md:max-h-none"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={getAssetPath(pageBannerArtPath("terms"))}
            alt=""
            className="absolute inset-0 size-full max-w-none object-cover object-right md:object-center"
          />
        </div>
        <div className="page-container relative flex flex-col gap-[var(--space-100)] py-[var(--space-400)] md:py-[var(--space-600)] lg:py-[var(--space-1000)]">
          <h1 className="section-title">
            {messages.pages.siteMap.title}
          </h1>
          <p className="text-medium-paragraph md:max-w-[280px] lg:max-w-none">
            {messages.pages.siteMap.description}
          </p>
        </div>
      </header>
      <div className="pl-[59px] pr-[39px] pb-[var(--space-1200)] pt-[var(--space-600)] md:page-container md:pb-[var(--space-2400)] md:pt-[var(--space-1200)]">
        <div className="page-measure flex flex-col gap-[var(--space-1000)] md:grid md:grid-cols-2 md:gap-x-[var(--space-600)]">
          {[groups.slice(0, 3), groups.slice(3)].map((column) => (
            <div
              key={column[0].id}
              className="flex min-w-0 flex-col gap-[var(--space-1000)]"
            >
              {column.map(({ id, title, links }) => (
                <section
                  key={id}
                  aria-labelledby={`site-map-${id}`}
                  className="flex flex-col gap-[var(--space-500)] md:gap-[var(--space-300)]"
                >
                  <h2
                    id={`site-map-${id}`}
                    className="font-bricolage-grotesque text-x-small-heading wrap-break-word"
                  >
                    {title}
                  </h2>
                  <ul className="flex flex-col gap-[var(--space-500)] md:gap-[var(--space-300)]">
                    {links.map(({ href, label, prefetchOnReach }) => {
                      const PageLink = prefetchOnReach
                        ? PrefetchOnReachLink
                        : Link;
                      return (
                        <li key={href}>
                          <PageLink
                            href={href}
                            className="rounded-[var(--radius-200)] text-medium-paragraph underline decoration-solid underline-offset-4 outline-none motion-control hover:opacity-80 focus-visible:shadow-[var(--shadow-focus-invert)]"
                          >
                            {label}
                          </PageLink>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          ))}
        </div>
      </div>
      {firstOnReach ? <PrefetchAfterLoad href={firstOnReach.href} /> : null}
    </div>
  );
}
