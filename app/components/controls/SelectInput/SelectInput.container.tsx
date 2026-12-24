"use client";

import React, {
  Children,
  type CSSProperties,
  type ReactNode,
  forwardRef,
  useId,
  useState,
  useRef,
  useCallback,
  memo,
  useImperativeHandle,
  useEffect,
  useLayoutEffect,
  useMemo,
} from "react";
import { useClickOutside } from "../../../hooks";
import { useTranslation } from "../../../contexts/MessagesContext";
import { SelectInputView } from "./SelectInput.view";
import type { SelectInputProps, SelectOptionData } from "./SelectInput.types";

/**
 * Figma: "Control / Select Input" (6287:7135). Custom-styled select dropdown
 * with a labelled trigger button and floating option menu.
 */
const SelectInputContainer = forwardRef<HTMLButtonElement, SelectInputProps>(
  (
    {
      id,
      labelText,
      hasAsterisk = false,
      hasHelpIcon = true,
      hasOptionalText = false,
      textHint = false,
      disabled = false,
      error = false,
      placeholder,
      className = "",
      children,
      value,
      onChange,
      options,
      labelledBy,
      listboxAriaLabel,
    },
    ref,
  ) => {
    const t = useTranslation("controlsChrome");

    const generatedId = useId();
    const selectId = id || `select-input-${generatedId}`;
    const labelId = `${selectId}-label`;
    const listboxId = `${selectId}-listbox`;
    const hintId = textHint ? `${selectId}-hint` : undefined;
    const [isOpen, setIsOpen] = useState(false);
    const [selectedValue, setSelectedValue] = useState(value || "");
    const [highlightedIndex, setHighlightedIndex] = useState(0);
    const [menuStyle, setMenuStyle] = useState<CSSProperties | null>(null);
    const selectRef = useRef<HTMLButtonElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);

    const optionItems = useMemo((): SelectOptionData[] => {
      if (options && Array.isArray(options)) return options;
      return Children.toArray(children).flatMap((child) => {
        if (!React.isValidElement(child) || child.type !== "option") return [];
        const optionProps = child.props as {
          value: string;
          children: ReactNode;
        };
        return [
          {
            value: optionProps.value,
            label: String(optionProps.children),
          },
        ];
      });
    }, [options, children]);

    // Sync internal state with external value prop
    useEffect(() => {
      if (value !== undefined && value !== selectedValue) {
        setSelectedValue(value);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [value]);

    useImperativeHandle(
      ref,
      () => selectRef.current as HTMLButtonElement | null,
    );

    const closeMenu = useCallback(() => {
      setIsOpen(false);
      setMenuStyle(null);
    }, []);

    // Handle click outside to close menu
    useClickOutside([menuRef, selectRef], closeMenu, isOpen);

    const indexForValue = useCallback(
      (current: string) => {
        const index = optionItems.findIndex((option) => option.value === current);
        return index >= 0 ? index : 0;
      },
      [optionItems],
    );

    const openMenu = useCallback(() => {
      const trigger = selectRef.current?.getBoundingClientRect();
      setMenuStyle({
        top: (trigger?.bottom ?? 0) + 4,
        left: trigger?.left ?? 0,
        width: Math.max(trigger?.width ?? 0, 200),
      });
      setHighlightedIndex(indexForValue(selectedValue));
      setIsOpen(true);
    }, [indexForValue, selectedValue]);

    useLayoutEffect(() => {
      if (!isOpen) {
        setMenuStyle(null);
        return;
      }
      const update = () => {
        const trigger = selectRef.current;
        if (!trigger) return;
        const rect = trigger.getBoundingClientRect();
        const menuHeight = menuRef.current?.offsetHeight ?? optionItems.length * 44 + 8;
        const gap = 4;
        const openUp =
          rect.bottom + gap + menuHeight > window.innerHeight &&
          rect.top > menuHeight + gap;
        setMenuStyle({
          top: openUp
            ? Math.max(8, rect.top - menuHeight - gap)
            : rect.bottom + gap,
          left: rect.left,
          width: Math.max(rect.width, 200),
        });
      };
      update();
      window.addEventListener("resize", update);
      window.addEventListener("scroll", update, true);
      return () => {
        window.removeEventListener("resize", update);
        window.removeEventListener("scroll", update, true);
      };
    }, [isOpen, optionItems.length, highlightedIndex]);

    // Handle option selection
    const handleOptionSelect = useCallback(
      (optionValue: string, optionText: string) => {
        setSelectedValue(optionValue);
        closeMenu();
        if (onChange) {
          onChange({ target: { value: optionValue, text: optionText } });
        }
        if (selectRef.current) {
          selectRef.current.focus();
        }
      },
      [closeMenu, onChange],
    );

    // Handle select button click
    const handleSelectClick = useCallback(() => {
      if (disabled) return;
      if (isOpen) {
        closeMenu();
        return;
      }
      openMenu();
    }, [closeMenu, disabled, isOpen, openMenu]);

    // Handle keyboard navigation
    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLButtonElement>) => {
        if (disabled) return;

        if (e.key === "ArrowDown") {
          e.preventDefault();
          if (!isOpen) {
            openMenu();
            return;
          }
          setHighlightedIndex((index) =>
            Math.min(index + 1, Math.max(optionItems.length - 1, 0)),
          );
          return;
        }
        if (e.key === "ArrowUp") {
          e.preventDefault();
          if (!isOpen) {
            openMenu();
            return;
          }
          setHighlightedIndex((index) => Math.max(index - 1, 0));
          return;
        }
        if (e.key === "Home" && isOpen) {
          e.preventDefault();
          setHighlightedIndex(0);
          return;
        }
        if (e.key === "End" && isOpen) {
          e.preventDefault();
          setHighlightedIndex(Math.max(optionItems.length - 1, 0));
          return;
        }
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          if (!isOpen) {
            openMenu();
            return;
          }
          const option = optionItems[highlightedIndex];
          if (option) {
            handleOptionSelect(option.value, option.label);
          }
          return;
        }
        if (e.key === "Escape") {
          if (!isOpen) return;
          e.preventDefault();
          e.stopPropagation();
          closeMenu();
        }
      },
      [
        closeMenu,
        disabled,
        handleOptionSelect,
        highlightedIndex,
        isOpen,
        openMenu,
        optionItems,
      ],
    );

    const handleMenuMouseDown = useCallback((event: React.MouseEvent) => {
      event.preventDefault();
    }, []);

    const handleBlur = useCallback(
      (event: React.FocusEvent<HTMLButtonElement>) => {
        const next = event.relatedTarget;
        if (next instanceof Node && menuRef.current?.contains(next)) return;
        closeMenu();
      },
      [closeMenu],
    );

    const selectedOption = optionItems.find(
      (option) => option.value === selectedValue,
    );

    return (
      <SelectInputView
        label={labelText}
        hasAsterisk={hasAsterisk}
        hasHelpIcon={hasHelpIcon}
        hasOptionalText={hasOptionalText}
        hint={textHint ? t("hintDefault") : undefined}
        hintId={hintId}
        disabled={disabled}
        error={error}
        className={className}
        options={optionItems}
        selectId={selectId}
        labelId={labelId}
        listboxId={listboxId}
        isOpen={isOpen}
        selectedValue={selectedValue}
        displayText={
          selectedOption?.label ?? placeholder ?? t("selectPlaceholder")
        }
        isFilled={Boolean(selectedValue && selectedOption)}
        highlightedIndex={highlightedIndex}
        menuStyle={menuStyle}
        ariaLabelledby={
          labelledBy || labelText
            ? [labelledBy, labelText && labelId, selectId]
                .filter(Boolean)
                .join(" ")
            : undefined
        }
        listboxAriaLabel={listboxAriaLabel ?? t("selectAriaLabel")}
        listboxLabelledBy={labelledBy}
        onButtonClick={handleSelectClick}
        onButtonKeyDown={handleKeyDown}
        onButtonBlur={handleBlur}
        onMenuMouseDown={handleMenuMouseDown}
        onOptionClick={handleOptionSelect}
        selectRef={selectRef}
        menuRef={menuRef}
      />
    );
  },
);

SelectInputContainer.displayName = "SelectInput";

export default memo(SelectInputContainer);
