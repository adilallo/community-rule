/**
 * Figma: "Site map / 1024-1440" (26166:457227)
 * https://www.figma.com/design/agv0VBLiBlcnSAaiAORgPR/Community-Rule-System?node-id=26166-457227
 */
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import messages from "../../../messages/en/index";
import { isPrivacyPolicyEnabled } from "../../../lib/privacyPolicyEnabled";
import { buildSiteMapGroups } from "../../../lib/siteMapGroups";
import { routeMetadata } from "../../../lib/siteMetadata";

export const metadata: Metadata = routeMetadata("/site-map", {
  title: messages.metadata.siteMap.title,
  description: messages.metadata.siteMap.description,
});

export default async function SiteMapPage() {
  // The privacy switch is read when the page is asked for, not at build time.
  await connection();
  const groups = buildSiteMapGroups({
    privacyEnabled: isPrivacyPolicyEnabled(),
  });

  return (
    <div
      data-figma-node="26166:457227"
      className="page-container flex flex-col gap-[var(--space-1000)] bg-[var(--color-surface-default-primary)] py-[var(--space-800)] text-[var(--color-content-default-primary)] md:gap-[var(--space-1200)] md:py-[var(--space-1400)] lg:pb-[80px]"
    >
      <h1 className="font-bricolage-grotesque text-small-display md:text-large-display">
        {messages.pages.siteMap.title}
      </h1>
      <div className="flex flex-col gap-[var(--space-1000)] md:block md:columns-2 md:gap-x-[var(--space-600)] lg:columns-3">
        {groups.map(({ id, title, links }) => (
          <section
            key={id}
            aria-labelledby={`site-map-${id}`}
            className="flex break-inside-avoid flex-col gap-[var(--space-400)] md:pb-[var(--space-1200)]"
          >
            <h2
              id={`site-map-${id}`}
              className="font-bricolage-grotesque text-x-small-heading md:text-small-heading"
            >
              {title}
            </h2>
            <ul className="flex flex-col gap-[var(--space-300)]">
              {links.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="inline-block rounded-[var(--radius-200)] text-large-paragraph text-[var(--color-content-default-secondary)] outline-none transition-colors duration-150 ease-out hover:text-[var(--color-content-default-primary)] hover:underline focus-visible:shadow-[var(--shadow-focus-default)]"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
