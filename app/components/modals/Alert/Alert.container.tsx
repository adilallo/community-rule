"use client";

/**
 * Figma: "Modal / Alert" (6351-14646)
 * https://www.figma.com/design/agv0VBLiBlcnSAaiAORgPR/Community-Rule-System?node-id=6351-14646
 */

import { memo } from "react";
import { useTranslation } from "../../../contexts/MessagesContext";
import type {
  AlertSizeValue,
  AlertStatusValue,
  AlertTypeValue,
} from "../../../../lib/propNormalization";
import type { IconName } from "../../asset/icon/Icon";
import { AlertView } from "./Alert.view";
import type { AlertProps } from "./Alert.types";

type AlertSizeKey = AlertSizeValue | "responsive";

const TOAST_PADDING_CLASS =
  "page-container pt-[var(--space-400)] pb-[var(--space-300)]";

const BANNER_PADDING_CLASS: Record<AlertSizeKey, string> = {
  s: "p-[var(--space-300)]",
  m: "px-[var(--space-600)] py-[var(--space-400)]",
  responsive:
    "p-[var(--space-300)] md:px-[var(--space-600)] md:py-[var(--space-400)]",
};

const NEUTRAL_PADDING_CLASS =
  "p-[var(--space-200)] pl-[var(--space-400)]";

const TITLE_CLASS: Record<AlertTypeValue, Record<AlertSizeKey, string>> = {
  toast: {
    s: "text-small-label",
    m: "text-medium-label",
    responsive: "text-small-label md:text-medium-label",
  },
  banner: {
    s: "text-small-label",
    m: "text-medium-label",
    responsive: "text-small-label md:text-medium-label",
  },
};

const DESCRIPTION_CLASS: Record<
  AlertTypeValue,
  Record<AlertSizeKey, string>
> = {
  toast: {
    s: "text-small-paragraph",
    m: "text-medium-paragraph",
    responsive: "text-small-paragraph md:text-medium-paragraph",
  },
  banner: {
    s: "text-small-paragraph",
    m: "text-medium-paragraph",
    responsive: "text-small-paragraph md:text-medium-paragraph",
  },
};

const STATUS_CLASS: Record<
  AlertStatusValue,
  {
    surface: string;
    edge: string;
    title: string;
    description: string;
    icon: string;
    close: string;
  }
> = {
  default: {
    surface: "bg-[var(--color-surface-default-tertiary)]",
    edge: "border-b-[var(--color-border-default-primary)]",
    title: "text-[var(--color-content-default-primary)]",
    description: "text-[var(--color-content-default-primary)]",
    icon: "text-[var(--color-content-default-brand-primary)]",
    close: "text-[var(--color-content-default-brand-primary)]",
  },
  positive: {
    surface: "bg-[var(--color-surface-invert-positive-secondary)]",
    edge: "border-b-[var(--color-border-invert-positive-primary)]",
    title: "text-[var(--color-content-invert-primary)]",
    description: "text-[var(--color-content-invert-secondary)]",
    icon: "text-[var(--color-content-invert-positive-primary)]",
    close: "text-[var(--color-content-invert-tertiary)]",
  },
  warning: {
    surface: "bg-[var(--color-surface-invert-warning-secondary)]",
    edge: "border-b-[var(--color-border-invert-warning-primary)]",
    title: "text-[var(--color-content-invert-primary)]",
    description: "text-[var(--color-content-invert-secondary)]",
    icon: "text-[var(--color-content-invert-warning-primary)]",
    close: "text-[var(--color-content-invert-tertiary)]",
  },
  danger: {
    surface: "bg-[var(--color-surface-invert-negative-secondary)]",
    edge: "border-b-[var(--color-border-invert-negative-primary)]",
    title: "text-[var(--color-content-invert-negative-primary)]",
    description: "text-[var(--color-content-invert-negative-primary)]",
    icon: "text-[var(--color-content-invert-negative-primary)]",
    close: "text-[var(--color-content-invert-tertiary)]",
  },
  neutral: {
    surface: "bg-transparent",
    edge: "outline-[var(--color-content-invert-primary)]",
    title: "text-[var(--color-content-invert-primary)]",
    description: "text-[var(--color-content-invert-primary)]",
    icon: "text-[var(--color-content-invert-primary)]",
    close: "text-[var(--color-content-invert-primary)]",
  },
};

const AlertContainer = memo<AlertProps>(
  ({
    title,
    description,
    status = "default",
    type: typeProp = "toast",
    size,
    hasLeadingIcon = true,
    leadingIconName,
    hasBodyText = true,
    onClose,
    hasTrailingIcon = Boolean(onClose),
    actionLabel,
    onAction,
    className = "",
  }) => {
    const t = useTranslation("controlsChrome");
    const neutral = status === "neutral";
    const type = neutral ? "banner" : typeProp;
    const sizeKey = size ?? "responsive";
    const colors = STATUS_CLASS[status];
    const iconName: IconName =
      leadingIconName ??
      (type === "toast" && (status === "positive" || status === "default")
        ? "check_circle"
        : "error");

    const surfaceClasses =
      type === "toast"
        ? `w-full rounded-t-[var(--radius-200)] border-b-[length:var(--border-large)] border-solid ${colors.edge}`
        : "rounded-[var(--radius-200)]";
    const paddingClasses =
      type === "toast"
        ? TOAST_PADDING_CLASS
        : neutral
          ? NEUTRAL_PADDING_CLASS
          : BANNER_PADDING_CLASS[sizeKey];

    return (
      <AlertView
        title={title}
        description={description}
        hasLeadingIcon={hasLeadingIcon}
        hasBodyText={hasBodyText}
        hasTrailingIcon={hasTrailingIcon && Boolean(onClose)}
        className={className}
        // The clear edge around a filled alert shows only in forced colors,
        // where the fill is dropped.
        surfaceClasses={`${surfaceClasses} ${neutral ? colors.edge : "outline-transparent"} outline-solid outline-1 -outline-offset-1 ${colors.surface} ${colors.title}`}
        contentClasses={`flex items-center gap-[var(--space-300)] ${paddingClasses}`}
        actionBesideText={type === "toast" || neutral}
        isActionButton={neutral}
        actionClasses={
          type === "toast"
            ? `relative shrink-0 self-start before:absolute before:-inset-3 md:self-center ${
                status === "default"
                  ? "focus-visible:shadow-[var(--shadow-focus-default)]"
                  : "focus-visible:shadow-[var(--shadow-focus-invert)]"
              } ${(hasBodyText && description ? DESCRIPTION_CLASS : TITLE_CLASS).toast[sizeKey]}`
            : "mt-[var(--space-100)] text-small-label focus-visible:shadow-[var(--shadow-focus-invert)]"
        }
        titleClasses={`${TITLE_CLASS[type][sizeKey]} w-full`}
        descriptionClasses={`${DESCRIPTION_CLASS[type][sizeKey]} ${colors.description} w-full`}
        iconName={iconName}
        iconClasses={`shrink-0 ${colors.icon}`}
        closePalette={status === "default" ? "default" : "inverse"}
        closeIconClasses={colors.close}
        onClose={onClose}
        closeAlertAriaLabel={t("closeAlert")}
        actionLabel={actionLabel}
        onAction={onAction}
      />
    );
  },
);

AlertContainer.displayName = "Alert";

export default AlertContainer;
