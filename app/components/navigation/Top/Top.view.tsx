import { memo, type CSSProperties, type ReactNode } from "react";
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
      className={`pointer-events-none absolute bottom-0 top-[var(--space-200)] -z-10 rounded-tr-[var(--radius-400)] md:rounded-tr-[var(--radius-500)] lg:top-[var(--space-400)] ${TAB_FILL} ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- decorative SVG, not content */}
      <img
        src={getAssetPath(ASSETS.UNION_XSM)}
        alt=""
        className="forced-colors:hidden absolute bottom-0 -right-[54px] h-[19px] w-[61px] max-w-none lg:hidden"
      />
      {/* eslint-disable-next-line @next/next/no-img-element -- decorative SVG */}
      <img
        src={getAssetPath(ASSETS.UNION_SM_MD_LG)}
        alt=""
        className="forced-colors:hidden absolute bottom-0 -right-[54px] hidden h-[25px] w-[61px] max-w-none lg:block xl:hidden"
      />
      {/* eslint-disable-next-line @next/next/no-img-element -- decorative SVG */}
      <img
        src={getAssetPath(ASSETS.UNION_XLG)}
        alt=""
        className="forced-colors:hidden absolute bottom-0 -right-[93px] hidden h-[42px] w-[105px] max-w-none xl:block"
      />
    </div>
  );
}

/**
 * Log in's or Profile's cell. On a phone it is as wide as the wider of the two
 * words, also when it is empty, so a late login or the way to Profile moves
 * nothing beside it.
 */
function AuthCell({
  folderTop,
  room,
  className,
  children,
}: {
  folderTop: boolean;
  room: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`relative flex min-h-11 items-center text-[length:var(--text-label-xxs)] max-md:min-w-[calc(var(--auth-room)+var(--space-500))] max-md:pr-[var(--space-300)] ${className}`}
      style={{ "--auth-room": room } as CSSProperties}
      data-top="auth"
    >
      {folderTop ? <TabEnd className="-left-8 right-1.5 md:hidden" /> : null}
      {children}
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
  logIn,
  profile,
  authWidths,
  createRule,
  avatarSources,
  schemaData,
}: TopViewProps) {
  const room = `max(${authWidths.logIn}em, ${authWidths.profile}em)`;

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
          className="isolate mx-auto flex min-h-11 max-w-[1440px] flex-wrap-reverse justify-end overflow-x-clip pl-[var(--space-500)] max-md:mr-[var(--space-200)] max-md:pr-[var(--space-300)] md:grid md:min-h-12 md:grid-cols-[auto_max-content_auto] md:justify-normal md:px-[var(--space-800)] lg:min-h-[88px] lg:grid-cols-[minmax(32px,1fr)_auto_minmax(max-content,1fr)] lg:px-[var(--space-1800)] xl:min-h-24"
          aria-label={navLabel}
        >
          <div
            className="relative flex min-h-11 min-w-0 items-center max-md:grow"
            data-top="logo"
          >
            {folderTop ? (
              <TabPiece className="-left-[var(--space-300)] right-0 rounded-tl-[var(--radius-400)] md:rounded-tl-[var(--radius-500)] md:-left-[var(--space-400)] lg:-left-[var(--space-1000)]" />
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
          {/* Profile follows About without a column of its own, so the three
              words stay where they are for everyone. From a tablet up it lies
              in the free space before Create rule. */}
          {logIn ? null : (
            <AuthCell
              folderTop={folderTop}
              room={room}
              className="md:col-start-3 md:row-start-1 md:-ml-[3px] md:justify-self-start lg:ml-[var(--space-300)]"
            >
              {profile ? (
                <TopMenuItem link={profile} inverse={folderTop} />
              ) : null}
            </AuthCell>
          )}
          <div className="flex min-h-11 max-md:contents md:col-start-3 md:row-start-1">
            {/* Without Log in the tab goes on over its room. From a desktop up
                that room is Profile's, so enlarged words don't overlap. */}
            <div
              className={`pointer-events-none relative grow max-md:hidden ${logIn ? "" : "text-[length:var(--text-label-xxs)] md:mr-[var(--space-300)] md:min-w-[calc(var(--log-in)+14px)] lg:mr-[var(--space-600)] lg:min-w-[calc(var(--profile)+36px)] lg:text-[length:var(--text-label-m)]"}`}
              style={
                {
                  "--log-in": `${authWidths.logIn}em`,
                  "--profile": `${authWidths.profile}em`,
                } as CSSProperties
              }
            >
              {folderTop ? <TabEnd className="-left-8 right-0" /> : null}
            </div>
            {logIn ? (
              <AuthCell
                folderTop={folderTop}
                room={room}
                className="justify-end md:pl-[var(--space-300)] md:pr-1.5 lg:min-w-[101px] lg:pr-[var(--space-300)] xl:min-w-[115px]"
              >
                <TopMenuItem
                  link={logIn}
                  inverse={folderTop}
                  className="md:menu-item-default"
                />
              </AuthCell>
            ) : null}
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
