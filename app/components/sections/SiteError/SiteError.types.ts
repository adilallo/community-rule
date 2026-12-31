export interface SiteErrorProps {
  /** Loads the part of the page that failed again. */
  onRetry: () => void;
}

export interface SiteErrorViewProps extends SiteErrorProps {
  message: string;
  retryLabel: string;
  homeLabel: string;
}
