import type { StatShapeVariant } from "../../asset/Shapes";

export interface StatProps {
  value: string;
  label: string;
  asOf?: string;
  asOfPrefix?: string;
  sourceHref?: string;
  sourceName?: string;
  shapeVariant?: StatShapeVariant;
  className?: string;
}

export interface StatViewProps extends StatProps {
  shapeVariant: StatShapeVariant;
}
