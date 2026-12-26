"use client";

/**
 * Figma: "Navigation / Top" (5944:17779)
 */

import { memo, useCallback, useState } from "react";
import { usePathname } from "next/navigation";
import { useAuthModal } from "../../../contexts/AuthModalContext";
import { useTranslation } from "../../../contexts/MessagesContext";
import { getAssetPath, ASSETS } from "../../../../lib/assetUtils";
import {
  PRODUCTION_SITE_ORIGIN,
  websiteJsonLd,
} from "../../../../lib/siteMetadata";
import { isPlainClick } from "../../../../lib/isPlainClick";
import { useCreateRuleLink } from "../../../hooks";
import { TopView } from "./Top.view";
import type { TopLink, TopProps } from "./Top.types";

const AVATAR_SOURCES = [
  getAssetPath(ASSETS.AVATAR_3),
  getAssetPath(ASSETS.AVATAR_2),
  getAssetPath(ASSETS.AVATAR_1),
] as const;

const NAV_LINKS = [
  { href: "/workshops", word: "workshops" },
  { href: "/learn", word: "learn" },
  { href: "/about", word: "about" },
] as const;

const TopContainer = memo<TopProps>(
  ({
    folderTop = false,
    loggedIn = false,
    hasProfile = true,
    hasLogIn = true,
    siteOrigin = PRODUCTION_SITE_ORIGIN,
  }) => {
    const pathname = usePathname();
    const { openLogin } = useAuthModal();
    const t = useTranslation("header");
    const tHome = useTranslation("homeHeader");

    const { createRuleLink, draftQuestion } = useCreateRuleLink();

    // Log in is a link so it works before the page's scripts run.
    const handleLogInClick = useCallback(
      (event: React.MouseEvent) => {
        if (!isPlainClick(event)) return;
        event.preventDefault();
        openLogin({
          variant: "default",
          nextPath: "/profile",
        });
      },
      [openLogin],
    );

    // The outline moves on the press; the address only changes once the new
    // page is there.
    const [pressed, setPressed] = useState<{
      href: string;
      from: string;
    } | null>(null);
    if (pressed && pressed.from !== pathname) setPressed(null);
    const selectedHref = pressed?.href ?? pathname;

    const markPressed = (href: string) => (event: React.MouseEvent) => {
      if (isPlainClick(event)) setPressed({ href, from: pathname });
    };

    const links: TopLink[] = NAV_LINKS.map(({ href, word }) => {
      const label = t(`navigation.${word}`);
      return {
        href,
        label,
        labelWidth: t(`wordWidths.${word}`),
        ariaLabel: t("ariaLabels.navigateToPage").replace("{text}", label),
        selected: selectedHref === href,
        onClick: markPressed(href),
      };
    });

    const authWidths = {
      logIn: t("wordWidths.logIn"),
      profile: t("wordWidths.profile"),
    };
    const logIn: TopLink | null =
      !loggedIn && hasLogIn
        ? {
            href: "/login",
            label: t("buttons.logIn"),
            labelWidth: authWidths.logIn,
            ariaLabel: t("ariaLabels.logInToAccount"),
            selected: selectedHref === "/login",
            onClick: handleLogInClick,
          }
        : null;
    const profile: TopLink | null =
      loggedIn && hasProfile && pathname !== "/profile"
        ? {
            href: "/profile",
            label: t("buttons.profile"),
            labelWidth: authWidths.profile,
            ariaLabel: t("ariaLabels.goToProfile"),
            selected: selectedHref === "/profile",
            onClick: markPressed("/profile"),
          }
        : null;

    return (
      <>
        <TopView
          folderTop={folderTop}
          headerLabel={
            folderTop
              ? tHome("ariaLabels.homePageNavigationHeader")
              : t("ariaLabels.mainNavigationHeader")
          }
          navLabel={t("ariaLabels.mainNavigation")}
          links={links}
          logIn={logIn}
          profile={profile}
          authWidths={authWidths}
          createRule={{
            label: t("buttons.createRule"),
            labelWidth: t("wordWidths.createRule"),
            ariaLabel: t("ariaLabels.createNewRule"),
            ...createRuleLink,
          }}
          avatarSources={AVATAR_SOURCES}
          schemaData={websiteJsonLd(siteOrigin)}
        />
        {draftQuestion}
      </>
    );
  },
);

TopContainer.displayName = "Top";

export default TopContainer;
