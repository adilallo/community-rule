export interface LogoWallProps {
  logos?: Array<{
    src: string;
    alt: string;
    width?: number;
    height?: number;
    size?: string;
  }>;
  className?: string;
}

export interface LogoWallViewProps {
  displayLogos: Array<{
    src: string;
    alt: string;
    width?: number;
    height?: number;
    size?: string;
  }>;
  className: string;
}
