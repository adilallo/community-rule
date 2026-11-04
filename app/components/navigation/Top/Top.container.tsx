"use client";

/**
 * Figma: "Navigation / Top" (5944:17779); Folder-top 320–429 (18583:22098),
 * 430–639 (18582:22056); standard 320–429 (18411:57843).
 */

import { memo, useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthModal } from "../../../contexts/AuthModalContext";
import { useTranslation } from "../../../contexts/MessagesContext";
import MenuItem from "../MenuItem";
import Button from "../../buttons/Button";
import AvatarContainer from "../../asset/AvatarContainer";
import Avatar from "../../asset/Avatar";
import { getAssetPath, ASSETS } from "../../../../lib/assetUtils";
import { prepareFreshCreateFlowEntrySync } from "../../../(app)/create/utils/prepareFreshCreateFlowEntry";
import { TopView } from "./Top.view";
import type { TopProps } from "./Top.types";

export const avatarImageSources = [
  getAssetPath(ASSETS.AVATAR_3),
  getAssetPath(ASSETS.AVATAR_2),
  getAssetPath(ASSETS.AVATAR_1),
] as const;

/** @deprecated Use `avatarImageSources` — alts are resolved in `TopContainer` via `topNav` messages. */
export const avatarImages = avatarImageSources.map((src, index) => ({
  src,
  alt: `Avatar ${3 - index}`,
}));

/** Padding/type that tracks lg/xl Menu sizes without cloning the items per breakpoint. */
const NAV_ITEM_RESPONSIVE_CLASS =
  "lg:px-[var(--space-400)] lg:py-[var(--space-400)] lg:h-[44px] lg:text-medium-label xl:text-x-large-label";

const FOLDER_NAV_ITEM_RESPONSIVE_CLASS =
  "md:px-[var(--space-200)] md:py-[var(--space-200)] md:h-[32px] md:text-x-small-label lg:px-[var(--space-400)] lg:py-[var(--space-400)] lg:h-[44px] lg:text-medium-label xl:text-x-large-label";

const CREATE_RULE_RESPONSIVE_CLASS =
  "lg:p-[var(--space-300)] lg:gap-[var(--space-150)] lg:text-medium-label xl:p-[var(--space-400)] xl:gap-[var(--space-200)] xl:text-x-large-label";

const FOLDER_CREATE_RULE_RESPONSIVE_CLASS =
  "md:p-[var(--space-200)] md:gap-[var(--space-050)] md:text-x-small-label lg:p-[var(--space-300)] lg:gap-[var(--space-150)] lg:text-medium-label xl:p-[var(--space-400)] xl:gap-[var(--space-200)] xl:text-x-large-label";

const TopContainer = memo<TopProps>(
  ({ folderTop = false, loggedIn = false, profile = false, logIn = true }) => {
    const pathname = usePathname();
    const router = useRouter();
    const { openLogin } = useAuthModal();
    const t = useTranslation("header");
    const tTopNav = useTranslation("topNav");

    /**
     * `Top` is hidden on `/create` routes by ConditionalNavigationClient, so
     * this button is always clicked from outside the wizard. Clears anonymous
     * `localStorage` synchronously and, when backend sync is on, fires the
     * server `DELETE /api/drafts/me` in the background. `SignedInDraftHydration`
     * reads the `create:fresh-entry-pending` sentinel and waits before fetching
     * (see {@link prepareFreshCreateFlowEntrySync}).
     */
    const handleCreateRuleClick = useCallback(() => {
      prepareFreshCreateFlowEntrySync({ signedIn: loggedIn });
      router.push("/create/informational");
    }, [loggedIn, router]);

    const schemaData = {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "CommunityRule",
      url: "https://communityrule.com",
      ...(folderTop && {
        description: tTopNav("schemaDescription"),
      }),
      potentialAction: {
        "@type": "SearchAction",
        target: "https://communityrule.com/search?q={search_term_string}",
        "query-input": "required name=search_term_string",
      },
    };

    const logoSize = folderTop ? "topNavFolderTop" : "topNavHeader";

    const navigationItems = [
      { href: "/workshops", text: t("navigation.workshops") },
      { href: "/learn", text: t("navigation.learn") },
      { href: "/about", text: t("navigation.about") },
    ];

    const renderNavigationItems = () => {
      const mode = folderTop ? "inverse" : "default";
      const sizeClass = folderTop
        ? FOLDER_NAV_ITEM_RESPONSIVE_CLASS
        : NAV_ITEM_RESPONSIVE_CLASS;

      return navigationItems.map((item) => (
        <MenuItem
          key={item.href}
          href={item.href}
          size="X Small"
          mode={mode}
          state={pathname === item.href ? "selected" : "default"}
          className={sizeClass}
          ariaLabel={t("ariaLabels.navigateToPage").replace(
            "{text}",
            item.text,
          )}
        >
          {item.text}
        </MenuItem>
      ));
    };

    const renderLoginButton = (className = "") => {
      const label = loggedIn ? t("buttons.profile") : t("buttons.logIn");
      const ariaLabel = loggedIn
        ? t("ariaLabels.goToProfile")
        : t("ariaLabels.logInToAccount");
      const navSelected =
        (loggedIn && pathname === "/profile") ||
        (!loggedIn && pathname === "/login");
      const loginClassName = [
        folderTop
          ? FOLDER_NAV_ITEM_RESPONSIVE_CLASS
          : NAV_ITEM_RESPONSIVE_CLASS,
        className,
      ]
        .filter(Boolean)
        .join(" ");
      const inFolderTab = folderTop && className.includes("md:hidden");
      const mode = inFolderTab ? "inverse" : "default";

      if (loggedIn) {
        return (
          <MenuItem
            href="/profile"
            size="X Small"
            mode={mode}
            state={navSelected ? "selected" : "default"}
            className={loginClassName}
            ariaLabel={ariaLabel}
          >
            {label}
          </MenuItem>
        );
      }

      return (
        <MenuItem
          buttonOnClick={() =>
            openLogin({
              variant: "default",
              backdropVariant: "blurredYellow",
              nextPath: pathname || "/",
            })
          }
          href="/login"
          size="X Small"
          mode={mode}
          state={navSelected ? "selected" : "default"}
          className={loginClassName}
          ariaLabel={ariaLabel}
        >
          {label}
        </MenuItem>
      );
    };

    const renderCreateRuleButton = () => {
      return (
        <Button
          size="xsmall"
          buttonType={folderTop ? "ghost" : "filled"}
          palette="default"
          onClick={handleCreateRuleClick}
          ariaLabel={t("ariaLabels.createNewRule")}
          className={
            folderTop
              ? FOLDER_CREATE_RULE_RESPONSIVE_CLASS
              : CREATE_RULE_RESPONSIVE_CLASS
          }
        >
          <AvatarContainer
            size="small"
            className={
              folderTop
                ? "max-sm:hidden md:-space-x-[9px] lg:-space-x-[var(--space-250)] xl:-space-x-[13px]"
                : "max-sm:hidden lg:-space-x-[var(--space-250)] xl:-space-x-[13px]"
            }
          >
            {avatarImageSources.map((src, index) => (
              <Avatar
                key={src}
                src={src}
                alt={tTopNav(`avatarAlts.${3 - index}`)}
                size="small"
                className={
                  folderTop
                    ? "md:h-[var(--sizing-450)] md:w-[var(--sizing-450)] lg:h-[var(--space-600)] lg:w-[var(--space-600)] xl:h-[var(--space-800)] xl:w-[var(--space-800)]"
                    : "lg:h-[var(--space-600)] lg:w-[var(--space-600)] xl:h-[var(--space-800)] xl:w-[var(--space-800)]"
                }
              />
            ))}
          </AvatarContainer>
          <span>{t("buttons.createRule")}</span>
        </Button>
      );
    };

    return (
      <TopView
        folderTop={folderTop}
        loggedIn={loggedIn}
        profile={profile}
        logIn={logIn}
        schemaData={schemaData}
        logoSize={logoSize}
        renderNavigationItems={renderNavigationItems}
        renderLoginButton={renderLoginButton}
        renderCreateRuleButton={renderCreateRuleButton}
      />
    );
  },
);

TopContainer.displayName = "Top";

export default TopContainer;
