import { memo } from "react";
import { ASSETS, getAssetPath } from "../../../../lib/assetUtils";
import Avatar from "../../asset/Avatar";
import AvatarContainer from "../../asset/AvatarContainer";
import Logo from "../../asset/Logo";
import Button from "../../buttons/Button";
import Menu from "../Menu";
import MenuItem from "../MenuItem";
import type { TopLink, TopViewProps } from "./Top.types";

/** Each control is drawn once; the size and palette change with the viewport. */
const STANDARD = {
  // Workshops gives up 2px a side below 640 so the row fits beside the
  // wordmark at 430.
  item: "max-md:first:px-0.5 lg:menu-item-l xl:menu-item-xl",
  auth: "lg:menu-item-l xl:menu-item-xl",
  create: "lg:button-l xl:button-xl",
  avatars:
    "max-sm:hidden md:h-4 md:-space-x-[9px] lg:h-auto lg:-space-x-[13px] xl:-space-x-4",
  avatar: "sm:size-4 md:size-[18px] lg:size-8 lg:border-2",
} as const;

const FOLDER_ITEM =
  "md:menu-item-m md:text-[length:var(--text-label-xs)] md:leading-[var(--text-label-xs--line-height)] lg:menu-item-l lg:text-[length:var(--text-label-m)] lg:leading-[var(--text-label-m--line-height)] xl:menu-item-xl xl:text-[length:var(--text-label-xl)] xl:leading-[var(--text-label-xl--line-height)]";

const FOLDER = {
  // Tight, so the four links fit between the wordmark and the tab's edge at 640.
  item: `md:max-lg:first:px-0.5 md:max-[700px]:px-1 ${FOLDER_ITEM}`,
  // The auth link sits on the yellow tab on phones and on black beside it
  // from 640.
  auth: `${FOLDER_ITEM} md:menu-item-default`,
  create: "md:button-s lg:button-l xl:button-xl",
  avatars:
    "max-sm:hidden md:h-4 md:-space-x-[9px] lg:h-auto lg:-space-x-[10px] xl:-space-x-[13px]",
  avatar: "sm:size-4 md:size-[18px] lg:size-6 xl:size-8 xl:border-2",
} as const;

function TopMenuItem({
  link,
  folderTop,
  className,
}: {
  link: TopLink;
  folderTop: boolean;
  className: string;
}) {
  return (
    <MenuItem
      href={link.href}
      size="X Small"
      palette={folderTop ? "inverse" : "default"}
      selected={link.selected}
      ariaLabel={link.ariaLabel}
      onClick={link.onClick}
      className={`${className} ${link.fromTablet ? "max-md:hidden" : ""}`}
    >
      {link.label}
    </MenuItem>
  );
}

function CreateRuleLink({
  folderTop,
  createRule,
  avatarSources,
  className = "",
}: Pick<TopViewProps, "folderTop" | "createRule" | "avatarSources"> & {
  className?: string;
}) {
  const styles = folderTop ? FOLDER : STANDARD;
  return (
    <Button
      href={createRule.href}
      size="xsmall"
      buttonType={folderTop ? "ghost" : "filled"}
      onClick={createRule.onClick}
      ariaLabel={createRule.ariaLabel}
      className={`${styles.create} ${className}`}
    >
      <AvatarContainer size="small" className={styles.avatars}>
        {avatarSources.map((src) => (
          <Avatar
            key={src}
            src={src}
            alt=""
            size="small"
            className={styles.avatar}
          />
        ))}
      </AvatarContainer>
      <span>{createRule.label}</span>
    </Button>
  );
}

function FolderTab() {
  return (
    <div
      aria-hidden
      className="pointer-events-none relative col-start-1 col-end-4 row-start-1 h-full rounded-t-[var(--radius-400)] bg-[var(--color-surface-invert-brand-primary)] sm:rounded-t-[var(--radius-500)] md:col-end-3"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- decorative SVG, not content */}
      <img
        src={getAssetPath(ASSETS.UNION_XSM)}
        alt=""
        className="forced-colors:hidden absolute -bottom-[3px] -right-[52px] h-[24px] w-[61px] sm:hidden"
      />
      {/* eslint-disable-next-line @next/next/no-img-element -- decorative SVG */}
      <img
        src={getAssetPath(ASSETS.UNION_SM_MD_LG)}
        alt=""
        className="forced-colors:hidden absolute -bottom-[3.7px] -right-[53px] hidden h-[31.5px] w-[61px] sm:block xl:hidden"
      />
      {/* eslint-disable-next-line @next/next/no-img-element -- decorative SVG */}
      <img
        src={getAssetPath(ASSETS.UNION_XLG)}
        alt=""
        className="forced-colors:hidden absolute -bottom-[6px] -right-[94px] hidden h-[53px] w-[105px] xl:block"
      />
    </div>
  );
}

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
  const jsonLd = (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaData) }}
    />
  );

  if (folderTop) {
    return (
      <>
        {jsonLd}
        <header
          className="w-full bg-transparent"
          role="banner"
          aria-label={headerLabel}
          data-figma-node="5944-17779"
        >
          <nav
            className="relative mx-auto grid max-w-[1440px] grid-cols-[auto_1fr_auto_auto] grid-rows-[40px] items-center pt-[var(--space-250)] pl-[var(--space-200)] pr-[var(--space-500)] sm:grid-rows-[52px] sm:pl-[var(--space-250)] md:pt-[var(--space-400)] md:pl-[var(--space-400)] md:pr-[var(--space-800)] lg:pl-[var(--space-600)] lg:pr-[var(--space-1800)] xl:grid-rows-[64px] xl:pt-[var(--space-600)]"
            aria-label={navLabel}
          >
            <FolderTab />
            <div className="relative col-start-1 row-start-1 pl-[var(--space-300)] sm:pl-[var(--space-250)] md:pl-[var(--space-400)] lg:pl-[var(--space-1000)]">
              <Logo size="topNavFolderTop" wordmark palette="inverse" />
            </div>
            <Menu
              size="X Small"
              className="max-[700px]:relative max-[700px]:col-start-2 max-[700px]:row-start-1 max-[700px]:gap-0 max-md:justify-self-end max-md:pr-0 md:max-[700px]:justify-self-center md:max-[700px]:px-0 min-[700px]:absolute min-[700px]:bottom-0 min-[700px]:left-1/2 min-[700px]:h-[52px] min-[700px]:-translate-x-1/2 xl:h-[64px] min-[700px]:gap-[var(--space-100)] xl:gap-[var(--space-300)]"
              data-top="nav"
            >
              {links.map((link) => (
                <TopMenuItem
                  key={link.href}
                  link={link}
                  folderTop
                  className={FOLDER.item}
                />
              ))}
            </Menu>
            <div
              className="relative col-start-3 row-start-1 flex pr-[var(--space-400)] sm:mr-[var(--space-200)] sm:pr-[var(--space-500)] md:mr-0 md:ml-[var(--space-300)] md:pr-[var(--space-100)] lg:ml-[var(--space-600)] xl:ml-[var(--space-800)] xl:pr-[var(--space-300)]"
              data-top="auth"
            >
              {authLink ? (
                <TopMenuItem
                  link={authLink}
                  folderTop
                  className={FOLDER.auth}
                />
              ) : null}
            </div>
            <CreateRuleLink
              folderTop
              createRule={createRule}
              avatarSources={avatarSources}
              className="relative col-start-4 row-start-1"
            />
          </nav>
        </header>
      </>
    );
  }

  return (
    <>
      {jsonLd}
      <header
        className="relative z-50 w-full bg-[var(--color-surface-default-primary)]"
        role="banner"
        aria-label={headerLabel}
        data-figma-node="5944-17779"
      >
        <nav
          className="mx-auto flex max-w-[1440px] items-center gap-[var(--space-200)] px-[var(--space-500)] py-[var(--space-200)] max-sm:min-h-[44px] sm:gap-[var(--space-100)] smd:gap-[var(--space-400)] md:px-[var(--space-800)] lg:grid lg:grid-cols-[minmax(max-content,1fr)_auto_minmax(max-content,1fr)] lg:gap-0 lg:px-[var(--space-1800)] lg:py-[var(--space-400)]"
          aria-label={navLabel}
        >
          <div className="mr-auto shrink-0" data-top="logo">
            <Logo size="topNavHeader" wordmark />
          </div>
          <Menu
            size="X Small"
            className="shrink-0 max-md:p-0 max-sm:gap-0 sm:max-md:gap-0.5 lg:gap-0 lg2:gap-[var(--space-300)]"
            data-top="nav"
          >
            {links.map((link) => (
              <TopMenuItem
                key={link.href}
                link={link}
                folderTop={false}
                className={STANDARD.item}
              />
            ))}
          </Menu>
          <div
            className="-ml-[var(--space-200)] flex shrink-0 items-center gap-[var(--space-200)] sm:-ml-0.5 sm:gap-[var(--space-100)] smd:-ml-3.5 smd:gap-[var(--space-400)] md:ml-0 md:gap-[var(--space-150)] lg:gap-[var(--space-300)] lg:justify-self-end xl:gap-[var(--space-400)]"
            data-top="auth"
          >
            {authLink ? (
              <TopMenuItem
                link={authLink}
                folderTop={false}
                className={STANDARD.auth}
              />
            ) : null}
            <CreateRuleLink
              folderTop={false}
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
