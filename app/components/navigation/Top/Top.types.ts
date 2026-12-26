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
  /** The label's width in the site's font, in em. */
  labelWidth: string;
  ariaLabel: string;
  selected: boolean;
  /** Keeps the link's room without the link, so the others stay in place. */
  placeholder?: boolean;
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
    labelWidth: string;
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
