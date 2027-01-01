import Icon from "../../asset/icon";
import Button from "../../buttons/Button";
import type { AlertViewProps } from "./Alert.types";

export function AlertView({
  title,
  description,
  hasLeadingIcon,
  hasBodyText,
  hasTrailingIcon,
  className,
  surfaceClasses,
  contentClasses,
  actionBesideText,
  isActionButton,
  actionClasses,
  titleClasses,
  descriptionClasses,
  iconName,
  iconClasses,
  closePalette,
  closeIconClasses,
  onClose,
  closeAlertAriaLabel,
  actionLabel,
  onAction,
  actionHref,
  quiet,
}: AlertViewProps) {
  const action =
    actionLabel && (onAction || actionHref) ? (
      isActionButton ? (
        <Button
          buttonType="outline"
          size="xsmall"
          palette={closePalette}
          onClick={onAction}
          href={actionHref}
          // One lower than the middle, so its words stand on the title's line.
          className={`${actionHref ? "" : "relative top-px"} md:button-s`}
        >
          {actionLabel}
        </Button>
      ) : (
        <button
          type="button"
          onClick={onAction}
          className={`cursor-pointer rounded-[var(--radius-100)] outline-none underline underline-offset-[3px] ${actionClasses}`}
        >
          {actionLabel}
        </button>
      )
    ) : null;

  return (
    <div
      className={`${surfaceClasses} ${className}`}
      role={quiet ? undefined : "alert"}
      data-figma-node="6351:14646"
    >
      <div className={contentClasses}>
        {hasLeadingIcon ? (
          <Icon name={iconName} className={iconClasses} />
        ) : null}
        <div
          className={`flex min-w-0 flex-1 ${
            actionBesideText
              ? `${isActionButton ? "" : "flex-wrap"} items-center justify-between gap-x-[var(--space-300)] gap-y-[var(--space-100)]`
              : "flex-col items-start justify-center"
          }`}
        >
          <div
            className={
              actionBesideText ? "min-w-0 max-w-[700px] flex-[1_1_180px]" : "w-full"
            }
          >
            <p className={titleClasses}>{title}</p>
            {hasBodyText && description ? (
              <p className={descriptionClasses}>{description}</p>
            ) : null}
          </div>
          {action}
        </div>
        {hasTrailingIcon ? (
          <Button
            buttonType="ghost"
            palette={closePalette}
            size="large"
            onClick={onClose}
            ariaLabel={closeAlertAriaLabel}
            hasText={false}
            leadingIcon={<Icon name="close" className={closeIconClasses} />}
          />
        ) : null}
      </div>
    </div>
  );
}
