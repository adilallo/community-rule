import { memo } from "react";
import type {
  SizeValue,
  ButtonTypeValue,
  ButtonPaletteValue,
} from "../../../../lib/propNormalization";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children?: React.ReactNode;
  /**
   * Button type (Figma prop).
   * @default "filled"
   */
  buttonType?: ButtonTypeValue;
  /**
   * Button palette (Figma prop).
   * @default "default"
   */
  palette?: ButtonPaletteValue;
  /**
   * Button size. To change it at a breakpoint, add the size utility to
   * `className`, for example `md:button-m`.
   * @default "xsmall"
   */
  size?: SizeValue;
  /**
   * Danger treatment beside Type. Renders the outline button in red.
   * @default false
   */
  danger?: boolean;
  /**
   * Whether to show `leadingIcon` (Figma prop).
   * @default true when `leadingIcon` is set
   */
  hasLeadingIcon?: boolean;
  leadingIcon?: React.ReactNode;
  /**
   * Whether to show `trailingIcon` (Figma prop).
   * @default true when `trailingIcon` is set
   */
  hasTrailingIcon?: boolean;
  trailingIcon?: React.ReactNode;
  /**
   * Whether to show the label (Figma prop). Give the button an `ariaLabel`
   * when this is false.
   * @default true
   */
  hasText?: boolean;
  /**
   * Figma `State=Loading`: a spinner before the label, in the resting colors.
   * The button ignores clicks but keeps focus.
   * @default false
   */
  loading?: boolean;
  className?: string;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
  onClick?: (
    _e: React.MouseEvent<HTMLButtonElement | HTMLAnchorElement>,
  ) => void;
  href?: string;
  target?: string;
  rel?: string;
  ariaLabel?: string;
}

const SIZE_CLASS: Record<SizeValue, string> = {
  xsmall: "button-xs",
  small: "button-s",
  medium: "button-m",
  large: "button-l",
  xlarge: "button-xl",
};

const DISABLED_DEFAULT =
  "disabled:bg-[var(--color-surface-default-secondary)] disabled:text-[var(--color-content-invert-tertiary)]";
const DISABLED_INVERSE =
  "disabled:bg-[var(--color-surface-invert-secondary)] disabled:text-[var(--color-content-default-tertiary)]";
const FOCUS_DEFAULT =
  "focus-visible:shadow-[var(--shadow-focus-default)] active:shadow-none";
const FOCUS_INVERSE =
  "focus-visible:shadow-[var(--shadow-focus-invert)] active:shadow-none";

type ButtonVariant =
  | "filled"
  | "filled-inverse"
  | "outline"
  | "outline-inverse"
  | "ghost"
  | "ghost-inverse"
  | "danger"
  | "danger-inverse";

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  filled: `bg-[var(--color-surface-invert-primary)] text-[var(--button-label,var(--color-content-invert-primary))] outline-transparent hover:text-[var(--color-content-invert-brand-primary)] hover:outline-[var(--color-border-invert-brand-primary)] hover:[--edge:var(--button-edge-filled-hover)] active:bg-[var(--color-surface-invert-brand-primary)] active:text-[var(--color-content-invert-primary)] active:outline-[var(--color-border-invert-brand-primary)] ${FOCUS_DEFAULT} ${DISABLED_DEFAULT}`,
  "filled-inverse": `bg-[var(--color-surface-default-secondary)] text-[var(--button-inverse-label,var(--color-content-default-primary))] outline-transparent hover:text-[var(--button-inverse-label-hover,var(--color-content-default-brand-primary))] hover:outline-[var(--color-border-default-brand-primary)] hover:[--edge:var(--button-edge-filled-hover)] active:bg-[var(--color-surface-default-brand-primary)] active:text-[var(--color-content-default-primary)] active:outline-[var(--color-border-default-brand-primary)] ${FOCUS_INVERSE} ${DISABLED_INVERSE}`,
  outline: `bg-transparent text-[var(--color-content-default-primary)] outline-[var(--color-border-invert-primary)] hover:text-[var(--color-content-default-brand-primary)] hover:outline-[var(--color-border-default-brand-primary)] active:text-[var(--color-content-default-primary)] active:outline-[var(--color-border-default-brand-primary)] ${FOCUS_DEFAULT} ${DISABLED_DEFAULT}`,
  "outline-inverse": `bg-transparent text-[var(--color-content-invert-primary)] outline-[var(--color-border-default-primary)] hover:text-[var(--color-content-invert-brand-primary)] hover:outline-[var(--color-border-invert-brand-primary)] active:text-[var(--color-content-invert-primary)] active:outline-[var(--color-border-invert-brand-primary)] ${FOCUS_INVERSE} ${DISABLED_INVERSE}`,
  ghost: `bg-transparent text-[var(--color-content-default-primary)] outline-transparent hover:text-[var(--color-content-default-brand-primary)] focus-visible:text-[var(--color-content-default-brand-primary)] active:text-[var(--color-content-default-primary)] active:outline-[var(--color-border-default-brand-primary)] ${FOCUS_DEFAULT} ${DISABLED_DEFAULT}`,
  "ghost-inverse": `bg-transparent text-[var(--color-content-invert-primary)] outline-transparent focus-visible:text-[var(--color-content-invert-brand-primary)] active:bg-[var(--color-surface-invert-brand-primary)] active:text-[var(--color-content-invert-primary)] active:outline-[var(--color-border-invert-brand-primary)] ${FOCUS_INVERSE} ${DISABLED_INVERSE}`,
  danger: `bg-transparent text-[var(--color-content-default-negative-primary)] outline-[var(--color-border-default-negative-primary)] hover:bg-[var(--color-surface-invert-negative-secondary)] hover:text-[var(--color-content-invert-negative-primary)] active:bg-[var(--color-surface-invert-negative-primary)] active:text-[var(--color-content-invert-primary)] ${FOCUS_DEFAULT} ${DISABLED_DEFAULT}`,
  "danger-inverse": `bg-transparent text-[var(--color-content-invert-negative-primary)] outline-[var(--color-border-invert-negative-primary)] active:bg-[var(--color-surface-default-negative-primary)] active:text-[var(--color-content-default-primary)] active:outline-[var(--color-border-default-negative-primary)] ${FOCUS_INVERSE} ${DISABLED_INVERSE}`,
};

// Hover and focus change color and edge only. Scale is for the press alone:
// on hover it blurs the label.
const BASE_CLASS =
  "inline-flex items-center justify-center box-border whitespace-nowrap shrink-0 touch-manipulation [-webkit-tap-highlight-color:transparent] rounded-[var(--radius-full)] font-inter cursor-pointer [--edge:var(--button-edge)] active:[--edge:var(--button-edge-active)] outline-solid outline-[length:var(--edge)] outline-offset-[calc(var(--edge)*-1)] transition-[transform,color,background-color,outline-color,box-shadow] duration-150 ease-out active:scale-[0.98] disabled:outline-transparent disabled:cursor-not-allowed disabled:active:scale-100";

const ICON_CLASS =
  "flex size-[var(--button-icon)] shrink-0 items-center justify-center [&>svg]:size-full [&>img]:size-full";

const Button = memo<ButtonProps>(
  ({
    children,
    buttonType = "filled",
    palette = "default",
    size = "xsmall",
    danger = false,
    leadingIcon,
    hasLeadingIcon = Boolean(leadingIcon),
    trailingIcon,
    hasTrailingIcon = Boolean(trailingIcon),
    hasText = true,
    loading = false,
    className = "",
    disabled = false,
    type: htmlType = "button",
    onClick,
    href,
    target,
    rel,
    ariaLabel,
    ...props
  }) => {
    const base = danger ? "danger" : buttonType;
    const variant: ButtonVariant =
      palette === "inverse" ? `${base}-inverse` : base;

    const combinedStyles = `${BASE_CLASS} ${SIZE_CLASS[size]} ${VARIANT_CLASS[variant]} ${className}`;

    const sharedA11y = {
      ...(ariaLabel && { "aria-label": ariaLabel }),
      ...((disabled || loading) && { "aria-disabled": true }),
      ...(loading && { "aria-busy": true }),
      tabIndex: disabled ? -1 : 0,
    };

    const handleClick: typeof onClick = loading
      ? (event) => event.preventDefault()
      : onClick;

    const content = (
      <>
        {loading ? (
          <span
            aria-hidden
            className="size-[var(--button-spinner)] shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent"
          />
        ) : hasLeadingIcon && leadingIcon ? (
          <span aria-hidden className={ICON_CLASS}>
            {leadingIcon}
          </span>
        ) : null}
        {hasText ? children : null}
        {hasTrailingIcon && trailingIcon ? (
          <span aria-hidden className={ICON_CLASS}>
            {trailingIcon}
          </span>
        ) : null}
      </>
    );

    if (href && !disabled) {
      return (
        <a
          href={href}
          className={combinedStyles}
          onClick={handleClick}
          {...sharedA11y}
          {...(target && { target })}
          {...(rel && { rel })}
        >
          {content}
        </a>
      );
    }

    return (
      <button
        type={htmlType}
        className={combinedStyles}
        disabled={disabled}
        onClick={handleClick}
        {...sharedA11y}
        {...props}
      >
        {content}
      </button>
    );
  },
);

Button.displayName = "Button";

export default Button;
