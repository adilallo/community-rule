import type React from "react";

export interface TopProps {
  className?: string;
  size?: "320-429" | "430-639" | "640-1023" | "1024-1440" | "1440+";
  loggedIn?: boolean;
  folderTop?: boolean;
  profile?: boolean;
  logIn?: boolean;
}

export interface TopViewProps {
  folderTop: boolean;
  loggedIn: boolean;
  profile: boolean;
  logIn: boolean;
  schemaData: {
    "@context": string;
    "@type": string;
    name: string;
    url: string;
    description?: string;
    potentialAction: {
      "@type": string;
      target: string;
      "query-input": string;
    };
  };
  logoSize: "topNavFolderTop" | "topNavHeader";
  renderNavigationItems: () => React.ReactNode;
  renderLoginButton: (_className?: string) => React.ReactNode;
  renderCreateRuleButton: () => React.ReactNode;
}
