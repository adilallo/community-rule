import type React from "react";

export interface TopProps {
  className?: string;
  size?: "320-429" | "430-639" | "640-1023" | "1024-1440" | "1440+";
  loggedIn?: boolean;
  folderTop?: boolean;
  profile?: boolean;
  logIn?: boolean;
  /** Absolute origin for the WebSite JSON-LD block. */
  siteOrigin?: string;
}

export interface TopViewProps {
  folderTop: boolean;
  loggedIn: boolean;
  profile: boolean;
  logIn: boolean;
  schemaData: {
    "@context": "https://schema.org";
    "@type": "WebSite";
    name: string;
    url: string;
  };
  logoSize: "topNavFolderTop" | "topNavHeader";
  renderNavigationItems: () => React.ReactNode;
  renderLoginButton: (_className?: string) => React.ReactNode;
  renderCreateRuleButton: () => React.ReactNode;
}
