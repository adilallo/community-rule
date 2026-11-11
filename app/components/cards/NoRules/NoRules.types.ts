export type NoRulesProps = {
  title: string;
  description: string;
  createLabel: string;
  browseLabel: string;
  onCreate: () => void;
  browseHref: string;
  className?: string;
};

export type NoRulesViewProps = NoRulesProps;
