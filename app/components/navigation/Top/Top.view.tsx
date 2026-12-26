import { memo } from "react";
import { ASSETS, getAssetPath } from "../../../../lib/assetUtils";
import Avatar from "../../asset/Avatar";
import AvatarContainer from "../../asset/AvatarContainer";
import Logo from "../../asset/Logo";
import Button from "../../buttons/Button";
import Menu from "../Menu";
import MenuItem from "../MenuItem";
import type { TopLink, TopViewProps } from "./Top.types";

const TAB_FILL = "bg-[var(--color-surface-invert-brand-primary)]";

/**
 * Keeps a word's room at its width in the site's font while a stand-in font
 * shows. The 0.2em lets the stand-in be a little wider; a longer word, as in a
 * translated page, still gets the room it needs.
 */
function SteadyWord({ children, width }: { children: string; width: string }) {
  return (
    <span
      className="-me-[0.2em] inline-block whitespace-nowrap"
      style={{ minWidth: `calc(${width}em + 0.2em)` }}
    >
      {children}
    </span>
  );
}

function TopMenuItem({
  link,
  inverse,
  className = "",
}: {
  link: TopLink;
  inverse: boolean;
  className?: string;
}) {
  return (
    <MenuItem
      href={link.href}
      size="X Small"
      palette={inverse ? "inverse" : "default"}
      selected={link.selected}
      ariaLabel={link.ariaLabel}
      onClick={link.onClick}
      className={`lg:menu-item-l ${className}`}
    >
      <SteadyWord width={link.labelWidth}>{link.label}</SteadyWord>
    </MenuItem>
  );
}

function CreateRuleLink({
  folderTop,
  createRule,
  avatarSources,
}: Pick<TopViewProps, "folderTop" | "createRule" | "avatarSources">) {
  return (
    <Button
      href={createRule.href}
      size="xsmall"
      buttonType={folderTop ? "ghost" : "filled"}
      onClick={createRule.onClick}
      ariaLabel={createRule.ariaLabel}
      className="self-center lg:button-l xl:button-xl xl:text-[length:var(--text-label-m)] xl:leading-[var(--text-label-m--line-height)]"
    >
      <AvatarContainer
        size="small"
        className="max-sm:hidden md:h-4 md:-space-x-[9px] lg:h-auto lg:-space-x-[13px] xl:-space-x-4"
      >
        {avatarSources.map((src) => (
          <Avatar
            key={src}
            src={src}
            alt=""
            size="small"
            className="sm:size-4 md:size-[18px] lg:size-8 lg:border-2"
          />
        ))}
      </AvatarContainer>
      <SteadyWord width={createRule.labelWidth}>{createRule.label}</SteadyWord>
    </Button>
  );
}

/**
 * Home's yellow tab lies behind the links in pieces, one to a cell, so it keeps
 * to the links when their text is enlarged. The pieces overlap: two that only
 * met inside a pixel would show a hairline.
 */
function TabPiece({ className }: { className: string }) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute bottom-0 top-[var(--space-200)] -z-10 lg:top-[var(--space-400)] ${TAB_FILL} ${className}`}
    />
  );
}

/** The tab's right end: its round corner and the curve into the hero. */
function TabEnd({ className }: { className: string }) {
  return (
    <div
      aria-hidden
      data-tab-end=""
      className={`pointer-events-none absolute bottom-0 top-[var(--space-200)] -z-10 rounded-tr-[var(--radius-400)] sm:rounded-tr-[var(--radius-500)] lg:top-[var(--space-400)] ${TAB_FILL} ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- decorative SVG, not content */}
      <img
        src={getAssetPath(ASSETS.UNION_XSM)}
        alt=""
        className="forced-colors:hidden absolute -bottom-[3px] -right-[52px] h-[24px] w-[61px] max-w-none sm:hidden"
      />
      {/* eslint-disable-next-line @next/next/no-img-element -- decorative SVG */}
      <img
        src={getAssetPath(ASSETS.UNION_SM_MD_LG)}
        alt=""
        className="forced-colors:hidden absolute -bottom-[3.7px] -right-[53px] hidden h-[31.5px] w-[61px] max-w-none sm:block xl:hidden"
      />
      {/* eslint-disable-next-line @next/next/no-img-element -- decorative SVG */}
      <img
        src={getAssetPath(ASSETS.UNION_XLG)}
        alt=""
        className="forced-colors:hidden absolute -bottom-[6px] -right-[94px] hidden h-[53px] w-[105px] max-w-none xl:block"
      />
    </div>
  );
}

/**
 * One layout for every page. Home only changes the colors and adds the tab, so
 * nothing moves on the way there and back.
 */
function TopView({
  folderTop,
  headerLabel,
  navLabel,
  links,
  authLink,
  createRule,
  avatarSources,
  schemaData,
}: TopViewProps) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaData) }}
      />
      <header
        className={`relative z-50 w-full ${folderTop ? "bg-transparent" : "bg-[var(--color-surface-default-primary)]"}`}
        role="banner"
        aria-label={headerLabel}
        data-figma-node="5944-17779"
      >
        {/* Enlarged links that no longer fit on a phone go to a row above, so
            the tab always meets the hero. */}
        <nav
          className="isolate mx-auto flex min-h-11 max-w-[1440px] flex-wrap-reverse justify-end overflow-x-clip pl-[var(--space-500)] max-md:mr-[var(--space-200)] max-md:pr-[var(--space-300)] md:grid md:min-h-12 md:grid-cols-[minmax(24px,auto)_minmax(max-content,1fr)_auto] md:px-[var(--space-800)] lg:min-h-[88px] lg:grid-cols-[minmax(32px,1fr)_auto_minmax(max-content,1fr)] lg:px-[var(--space-1800)] xl:min-h-24"
          aria-label={navLabel}
        >
          <div
            className="relative flex min-h-11 min-w-0 items-center max-md:grow"
            data-top="logo"
          >
            {folderTop ? (
              <TabPiece className="-left-[var(--space-300)] right-0 rounded-tl-[var(--radius-400)] sm:rounded-tl-[var(--radius-500)] md:-left-[var(--space-400)] lg:-left-[var(--space-1000)]" />
            ) : null}
            <Logo
              size="topNav"
              wordmark
              palette={folderTop ? "inverse" : "default"}
            />
          </div>
          <Menu
            size="X Small"
            className="relative justify-center max-md:gap-0 max-md:p-0 md:pl-[var(--space-400)] lg:gap-[var(--space-300)] lg:px-0"
            data-top="nav"
          >
            {folderTop ? (
              <TabPiece className="-left-0.5 right-0 md:right-6" />
            ) : null}
            {links.map((link) => (
              <TopMenuItem key={link.href} link={link} inverse={folderTop} />
            ))}
          </Menu>
          <div className="flex min-h-11 max-md:contents">
            <div className="relative grow max-md:hidden">
              {folderTop ? <TabEnd className="-left-8 right-0" /> : null}
            </div>
            <div
              className={`relative flex min-h-11 items-center pr-[var(--space-300)] md:pr-1.5 lg:pr-[var(--space-300)] ${authLink ? "md:pl-[var(--space-300)] lg:pl-[18px] xl:pl-8" : "md:pl-1.5 lg:pl-[var(--space-300)]"}`}
              data-top="auth"
            >
              {folderTop ? (
                <TabEnd className="-left-8 right-1.5 md:hidden" />
              ) : null}
              {authLink ? (
                <TopMenuItem
                  link={authLink}
                  inverse={folderTop}
                  className={`md:menu-item-default ${authLink.placeholder ? "invisible" : ""}`}
                />
              ) : null}
            </div>
            <CreateRuleLink
              folderTop={folderTop}
              createRule={createRule}
              avatarSources={avatarSources}
            />
          </div>
        </nav>
      </header>
    </>
  );
}

TopView.displayName = "TopView";

export default memo(TopView);
export { TopView };
