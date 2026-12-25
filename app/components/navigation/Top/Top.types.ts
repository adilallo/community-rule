import type React from "react";

export interface TopProps {
  /** Whether a reader is signed in (Figma prop). */
  loggedIn?: boolean;
  /** Home's folder tab (Figma prop). */
  folderTop?: boolean;
  /**
   * Whether to show Profile when `loggedIn` (Figma prop).
   * @default true
   */
  hasProfile?: boolean;
  /**
   * Whether to show Log in when signed out (Figma prop).
   * @default true
   */
  hasLogIn?: boolean;
  /** Absolute origin for the WebSite JSON-LD block. */
  siteOrigin?: string;
}

export interface TopLink {
  href: string;
  label: string;
  ariaLabel: string;
  selected: boolean;
  /** Left out below 640, where the row has no room for it. */
  fromTablet?: boolean;
  onClick?: (_event: React.MouseEvent<HTMLAnchorElement>) => void;
}

export interface TopViewProps {
  folderTop: boolean;
  headerLabel: string;
  navLabel: string;
  links: TopLink[];
  /** Log in or Profile, or null when neither shows. */
  authLink: TopLink | null;
  createRule: {
    href: string;
    label: string;
    ariaLabel: string;
    onClick: (
      _event: React.MouseEvent<HTMLButtonElement | HTMLAnchorElement>,
    ) => void;
  };
  avatarSources: readonly string[];
  schemaData: {
    "@context": "https://schema.org";
    "@type": "WebSite";
    name: string;
    url: string;
  };
}
