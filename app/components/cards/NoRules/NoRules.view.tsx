"use client";

import { memo } from "react";
import Button from "../../buttons/Button";
import NavigationLink from "../../navigation/Link";
import type { NoRulesViewProps } from "./NoRules.types";

/** The links are 20 tall. The padding makes the press area 24, and the margin takes it back. */
const LINK_CLASS = "-m-[2px] p-[2px]";

export const NoRulesView = memo(function NoRulesView({
  title,
  description,
  createLabel,
  browseLabel,
  onCreate,
  browseHref,
  kitLabel,
  kitHref,
  className = "",
}: NoRulesViewProps) {
  return (
    <div
      className={`flex w-full flex-col items-start gap-4 rounded-[var(--radius-300)] border border-dashed border-[var(--color-border-default-secondary)] p-8 ${className}`.trim()}
      data-figma-node="25032:50447"
    >
      <h3 className="w-full font-bricolage-grotesque text-x-small-heading text-[var(--color-content-default-primary)]">
        {title}
      </h3>
      <p className="measure-medium w-full text-medium-paragraph text-[var(--color-content-default-secondary)]">
        {description}
      </p>
      <div className="flex w-full flex-wrap items-baseline gap-x-4 gap-y-3 pt-2 [--link-line:var(--text-small-paragraph--line-height)] [--link-text:var(--text-small-paragraph)]">
        <Button
          type="button"
          size="large"
          buttonType="filled"
          palette="default"
          onClick={onCreate}
        >
          {createLabel}
        </Button>
        <NavigationLink
          href={browseHref}
          variant="paragraph"
          type="primary"
          palette="inverse"
          className={LINK_CLASS}
        >
          {browseLabel}
        </NavigationLink>
        {kitLabel && kitHref ? (
          <NavigationLink
            href={kitHref}
            variant="paragraph"
            type="primary"
            palette="inverse"
            className={LINK_CLASS}
          >
            {kitLabel}
          </NavigationLink>
        ) : null}
      </div>
    </div>
  );
});

NoRulesView.displayName = "NoRulesView";
