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
  actionLook,
  isActionWrapping,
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
}: AlertViewProps) {
  const action =
    actionLabel && onAction ? (
      actionBesideText ? (
        <Button
          {...actionLook}
          palette={closePalette}
          onClick={onAction}
        >
          {actionLabel}
        </Button>
      ) : (
        <button
          type="button"
          onClick={onAction}
          className="mt-[var(--space-100)] cursor-pointer text-small-label underline underline-offset-[3px]"
        >
          {actionLabel}
        </button>
      )
    ) : null;

  return (
    <div
      className={`${surfaceClasses} ${className}`}
      role="alert"
      data-figma-node="6351:14646"
    >
      <div className={contentClasses}>
        {hasLeadingIcon ? (
          <Icon name={iconName} className={iconClasses} />
        ) : null}
        <div
          className={`flex min-w-0 flex-1 ${
            actionBesideText
              ? `${isActionWrapping ? "flex-wrap" : ""} items-center justify-between gap-x-[var(--space-300)] gap-y-[var(--space-100)]`
              : "flex-col items-start justify-center"
          }`}
        >
          <div
            className={
              actionBesideText ? "min-w-0 max-w-[760px] flex-[1_1_180px]" : "w-full"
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
