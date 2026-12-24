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
  containerClasses,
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
  return (
    <div
      className={`${containerClasses} ${className}`}
      role="alert"
      data-figma-node="6351:14646"
    >
      {hasLeadingIcon ? <Icon name={iconName} className={iconClasses} /> : null}
      <div className="flex min-w-0 flex-1 flex-col items-start justify-center">
        <p className={titleClasses}>{title}</p>
        {hasBodyText && description ? (
          <p className={descriptionClasses}>{description}</p>
        ) : null}
        {actionLabel && onAction ? (
          <button
            type="button"
            onClick={onAction}
            className="mt-[var(--space-100)] cursor-pointer text-small-label underline underline-offset-[3px]"
          >
            {actionLabel}
          </button>
        ) : null}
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
  );
}
