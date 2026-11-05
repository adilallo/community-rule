import type { AlertViewProps } from "./Alert.types";
import Button from "../../buttons/Button";

export function AlertView({
  title,
  description,
  status: _status,
  type: _type,
  hasLeadingIcon,
  hasBodyText,
  hasTrailingIcon,
  className,
  containerClasses,
  containerStyle,
  titleClasses,
  descriptionClasses,
  iconColor,
  closeButtonIconColor,
  onClose,
  closeAlertAriaLabel,
  actionLabel,
  onAction,
}: AlertViewProps) {
  const getIcon = () => {
    // Use the Icon_Alert.svg with dynamic fill color
    // The SVG has a fill that we'll override with the iconColor
    // Icon is 19x19px with 2.5px spacing in a 24x24px bounding box
    return (
      <svg
        width="19"
        height="19"
        viewBox="0 0 19 19"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M9.49998 14.2307C9.72883 14.2307 9.92065 14.1533 10.0755 13.9985C10.2303 13.8437 10.3077 13.6519 10.3077 13.4231C10.3077 13.1942 10.2303 13.0024 10.0755 12.8476C9.92065 12.6928 9.72883 12.6154 9.49998 12.6154C9.27112 12.6154 9.0793 12.6928 8.9245 12.8476C8.7697 13.0024 8.6923 13.1942 8.6923 13.4231C8.6923 13.6519 8.7697 13.8437 8.9245 13.9985C9.0793 14.1533 9.27112 14.2307 9.49998 14.2307ZM8.75 10.5769H10.25V4.5769H8.75V10.5769ZM9.50165 19C8.18772 19 6.95268 18.7506 5.79655 18.252C4.6404 17.7533 3.63472 17.0765 2.7795 16.2217C1.92427 15.3669 1.24721 14.3616 0.748325 13.206C0.249442 12.0504 0 10.8156 0 9.50165C0 8.18772 0.249334 6.95268 0.748 5.79655C1.24667 4.6404 1.92342 3.63472 2.77825 2.7795C3.6331 1.92427 4.63834 1.24721 5.79398 0.748326C6.94959 0.249443 8.18437 0 9.4983 0C10.8122 0 12.0473 0.249334 13.2034 0.748001C14.3596 1.24667 15.3652 1.92342 16.2205 2.77825C17.0757 3.6331 17.7527 4.63834 18.2516 5.79398C18.7505 6.94959 19 8.18437 19 9.4983C19 10.8122 18.7506 12.0473 18.252 13.2034C17.7533 14.3596 17.0765 15.3652 16.2217 16.2205C15.3669 17.0757 14.3616 17.7527 13.206 18.2516C12.0504 18.7505 10.8156 19 9.50165 19ZM9.49998 17.5C11.7333 17.5 13.625 16.725 15.175 15.175C16.725 13.625 17.5 11.7333 17.5 9.49998C17.5 7.26664 16.725 5.37498 15.175 3.82498C13.625 2.27498 11.7333 1.49998 9.49998 1.49998C7.26664 1.49998 5.37498 2.27498 3.82498 3.82498C2.27498 5.37498 1.49998 7.26664 1.49998 9.49998C1.49998 11.7333 2.27498 13.625 3.82498 15.175C5.37498 16.725 7.26664 17.5 9.49998 17.5Z"
          fill={iconColor}
        />
      </svg>
    );
  };

  return (
    <div
      className={`${containerClasses} ${className}`}
      style={containerStyle}
      role="alert"
    >
      {hasLeadingIcon && (
        <div className="shrink-0 w-[24px] h-[24px] flex items-center justify-center">
          {getIcon()}
        </div>
      )}
      <div className="flex flex-1 flex-col items-start justify-center min-h-0 min-w-0">
        <p className={titleClasses}>{title}</p>
        {hasBodyText && description && (
          <p className={descriptionClasses}>{description}</p>
        )}
        {actionLabel && onAction ? (
          <button
            type="button"
            onClick={onAction}
            className="mt-[var(--space-100)] cursor-pointer text-small-label text-[color:var(--color-content-invert-primary)] underline underline-offset-[3px]"
          >
            {actionLabel}
          </button>
        ) : null}
      </div>
      {hasTrailingIcon && onClose ? (
        <Button
          buttonType="ghost"
          palette="default"
          size="large"
          onClick={onClose}
          ariaLabel={closeAlertAriaLabel}
          className="shrink-0 [&_svg_path]:transition-colors [&_svg_path]:duration-200 hover:[&_svg_path]:fill-[var(--color-content-default-primary)]"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <mask
              id="mask0_21296_8285"
              style={{ maskType: "alpha" }}
              maskUnits="userSpaceOnUse"
              x="0"
              y="0"
              width="20"
              height="20"
            >
              <rect width="20" height="20" fill="var(--color-gray-200)" />
            </mask>
            <g mask="url(#mask0_21296_8285)">
              <path
                d="M5.33327 15.5448L4.45508 14.6666L9.12174 9.99993L4.45508 5.33327L5.33327 4.45508L9.99993 9.12174L14.6666 4.45508L15.5448 5.33327L10.8781 9.99993L15.5448 14.6666L14.6666 15.5448L9.99993 10.8781L5.33327 15.5448Z"
                fill={closeButtonIconColor}
              />
            </g>
          </svg>
        </Button>
      ) : null}
    </div>
  );
}
