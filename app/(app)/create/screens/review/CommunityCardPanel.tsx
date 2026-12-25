"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import Button from "../../../../components/buttons/Button";
import Icon from "../../../../components/asset/icon";
import CheckboxGroup from "../../../../components/controls/CheckboxGroup";
import TextArea from "../../../../components/controls/TextArea";
import TextInput from "../../../../components/controls/TextInput";
import CreateModalFrame from "../../../../components/modals/Create/CreateModalFrame.container";
import { useCreateModalA11y } from "../../../../components/modals/Create/useCreateModalA11y";
import type { CommunityCardAnswer } from "../../../../../lib/create/communityCardAnswers";
import { clampCreateFlowField } from "../../../../../lib/create/createFlowFieldLimits";

const WINDOW_MARGIN_PX = 16;
const GAP_PX = 8;

/** Escape or a press outside closes with no change. */
function useDismiss(
  ref: RefObject<HTMLElement | null>,
  openerId: string,
  onClose: () => void,
): void {
  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const onMouseDown = (event: MouseEvent) => {
      const target = event.target as Element;
      if (ref.current?.contains(target)) return;
      if (document.getElementById(openerId)?.contains(target)) return;
      // Pressing plain page area would take focus off the opener again.
      if (!target.closest("button, a, input, textarea")) event.preventDefault();
      onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onMouseDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onMouseDown);
    };
  }, [ref, openerId, onClose]);
}

interface PanelProps {
  openerId: string;
  title: string;
  /** From 640px; a phone sheet is as wide as the window. */
  widthClassName?: string;
  onClose: () => void;
  children: ReactNode;
}

function CardPopover({
  openerId,
  title,
  widthClassName = "w-[274px]",
  onClose,
  children,
}: PanelProps) {
  const titleId = useId();
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(ref, openerId, onClose);

  useLayoutEffect(() => {
    const panel = ref.current;
    if (!panel) return;
    const place = () => {
      const opener = document.getElementById(openerId);
      if (!opener) return;
      const rect = opener.getBoundingClientRect();
      const below = rect.bottom + GAP_PX;
      const above = rect.top - GAP_PX - panel.offsetHeight;
      const lowest = window.innerHeight - WINDOW_MARGIN_PX - panel.offsetHeight;
      const top =
        below <= lowest || above < WINDOW_MARGIN_PX
          ? Math.min(below, lowest)
          : above;
      const farthest = window.innerWidth - WINDOW_MARGIN_PX - panel.offsetWidth;
      panel.style.top = `${Math.max(WINDOW_MARGIN_PX, top)}px`;
      panel.style.left = `${Math.max(WINDOW_MARGIN_PX, Math.min(rect.left, farthest))}px`;
    };
    place();
    panel.querySelector<HTMLElement>('[tabindex="0"], input')?.focus();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [openerId]);

  return (
    <div
      ref={ref}
      role="dialog"
      aria-labelledby={titleId}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (next && !event.currentTarget.contains(next)) onClose();
      }}
      className={`section-clear scrollbar-design fixed z-50 max-h-[calc(100dvh-32px)] max-w-[calc(100vw-32px)] overflow-y-auto rounded-[var(--radius-300)] bg-[var(--color-surface-default-primary)] p-[var(--space-400)] shadow-[0_8px_16px_rgba(0,0,0,0.3)] outline outline-1 outline-[var(--color-border-default-tertiary)] ${widthClassName}`}
    >
      <p
        id={titleId}
        className="text-small-paragraph text-[color:var(--color-content-default-secondary)]"
      >
        {title}
      </p>
      {children}
    </div>
  );
}

function CardSheet({ title, onClose, children }: PanelProps) {
  const titleId = useId();
  const overlayRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  useCreateModalA11y(true, onClose, dialogRef);

  return (
    <CreateModalFrame
      isOpen
      onOverlayClick={onClose}
      ariaLabelledBy={titleId}
      overlayRef={overlayRef}
      dialogRef={dialogRef}
      presentation="bottomSheet"
      className="overflow-y-auto !bg-[var(--color-surface-default-secondary)] px-[var(--space-500)] py-[var(--space-600)]"
    >
      <h2
        id={titleId}
        className="font-bricolage-grotesque text-[20px] font-bold leading-[28px] text-[color:var(--color-content-default-primary)]"
      >
        {title}
      </h2>
      {children}
    </CreateModalFrame>
  );
}

/** Holds one answer of the community card: a small box beside its button, or a sheet on phones. */
export function CommunityCardPanel({
  mdUp,
  ...props
}: PanelProps & { mdUp: boolean }) {
  return mdUp ? <CardPopover {...props} /> : <CardSheet {...props} />;
}

export function CommunityCardList({
  label,
  items,
  currentId,
  isMenu = false,
  onPick,
}: {
  label: string;
  items: readonly CommunityCardAnswer[];
  currentId?: string;
  /** The rows do something, instead of being the answer. */
  isMenu?: boolean;
  onPick: (_id: string) => void;
}) {
  const [active, setActive] = useState(() =>
    Math.max(
      0,
      items.findIndex((item) => item.id === currentId),
    ),
  );

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onPick(items[active].id);
      return;
    }
    const last = items.length - 1;
    const next = {
      ArrowDown: Math.min(active + 1, last),
      ArrowUp: Math.max(active - 1, 0),
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(next);
    (event.currentTarget.children[next] as HTMLElement).focus();
  };

  return (
    <div
      role={isMenu ? "menu" : "listbox"}
      aria-label={label}
      onKeyDown={onKeyDown}
      className="flex flex-col max-md:pt-[var(--space-100)] md:-mb-[var(--space-200)]"
    >
      {items.map((item, index) => (
        <div
          key={item.id}
          role={isMenu ? "menuitem" : "option"}
          aria-selected={isMenu ? undefined : item.id === currentId}
          tabIndex={index === active ? 0 : -1}
          onClick={() => onPick(item.id)}
          className="-mx-[var(--space-200)] flex min-h-[44px] cursor-pointer items-center justify-between gap-[var(--space-200)] rounded-[var(--radius-200)] px-[var(--space-200)] text-[14px] font-medium leading-[20px] text-[color:var(--color-content-default-primary)] hover:bg-white/10 focus-visible:shadow-[var(--shadow-focus-default)] focus-visible:outline-none active:bg-white/20 md:min-h-[36px]"
        >
          {item.label}
          {item.id === currentId ? (
            <Icon name="check" size={16} className="shrink-0" />
          ) : null}
        </div>
      ))}
    </div>
  );
}

export function CommunityCardChecks({
  label,
  options,
  value,
  doneLabel,
  onSave,
}: {
  label: string;
  options: readonly CommunityCardAnswer[];
  value: readonly string[];
  doneLabel: string;
  onSave: (_ids: string[]) => void;
}) {
  const [ticked, setTicked] = useState<string[]>([...value]);
  return (
    <div className="flex flex-col items-start gap-[var(--space-400)] pt-[var(--space-400)] md:gap-3.5">
      <CheckboxGroup
        aria-label={label}
        className="!gap-[var(--space-400)] md:!gap-3.5 [&>label]:relative [&>label]:items-center [&>label]:before:absolute [&>label]:before:inset-x-0 [&>label]:before:-inset-y-2.5"
        options={options.map((option) => ({
          value: option.id,
          label: option.label,
        }))}
        value={ticked}
        onChange={({ value: next }) => setTicked(next)}
      />
      <Button size="small" onClick={() => onSave(ticked)}>
        {doneLabel}
      </Button>
    </div>
  );
}

function caretToEnd(field: HTMLInputElement | HTMLTextAreaElement) {
  field.setSelectionRange(field.value.length, field.value.length);
}

interface TextProps {
  label: string;
  value: string;
  maxLength: number;
  doneLabel: string;
  onSave: (_value: string) => void;
}

/** One line of text, or the description on phones. Enter saves both. */
export function CommunityCardTextForm({
  label,
  value,
  maxLength,
  placeholder,
  hint,
  countTemplate,
  doneLabel,
  doneBeside = false,
  onSave,
}: TextProps & {
  placeholder?: string;
  hint?: string;
  /** Makes the field a text area with a count under it. */
  countTemplate?: string;
  doneBeside?: boolean;
}) {
  const [draft, setDraft] = useState(value);
  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSave(draft);
  };
  const done = (
    <Button type="submit" size="small">
      {doneLabel}
    </Button>
  );
  const field = {
    label,
    hasFormHeader: false,
    hasHelpIcon: false,
    placeholder,
    value: draft,
    maxLength,
  };
  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-col items-start gap-[var(--space-400)] pt-[var(--space-300)]"
    >
      <div
        className={
          doneBeside
            ? "grid w-full grid-cols-[1fr_auto] items-start gap-x-[var(--space-250)] [&>button]:mt-[7px]"
            : "w-full"
        }
      >
        {countTemplate ? (
          <TextArea
            {...field}
            className="!bg-[var(--color-surface-default-primary)]"
            textHint={countTemplate
              .replace("{current}", String(draft.length))
              .replace("{max}", String(maxLength))}
            onFocus={(event) => caretToEnd(event.target)}
            onChange={(event) =>
              setDraft(oneLine(event.target.value, maxLength))
            }
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing)
                return;
              event.preventDefault();
              onSave(draft);
            }}
          />
        ) : (
          <TextInput
            {...field}
            className="!bg-[var(--color-surface-default-primary)] max-md:!h-12"
            textHint={hint}
            onFocus={(event) => caretToEnd(event.target)}
            onChange={(event) =>
              setDraft(oneLine(event.target.value, maxLength))
            }
          />
        )}
        {doneBeside ? done : null}
      </div>
      {doneBeside ? null : done}
    </form>
  );
}

function oneLine(value: string, maxLength: number): string {
  return clampCreateFlowField(value.replace(/\s*\n\s*/g, " "), maxLength);
}

/**
 * Edits the name or the description where it stands. The invisible copy of the
 * text keeps the row as tall as it was, in browsers without `field-sizing` too.
 */
export function CommunityCardInlineEdit({
  openerId,
  label,
  value,
  maxLength,
  doneLabel,
  textClassName,
  onSave,
  onClose,
}: TextProps & {
  openerId: string;
  textClassName: string;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(value);
  const formRef = useRef<HTMLFormElement>(null);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  useDismiss(formRef, openerId, onClose);
  useLayoutEffect(() => {
    if (!fieldRef.current) return;
    fieldRef.current.focus();
    caretToEnd(fieldRef.current);
  }, []);

  return (
    <form
      ref={formRef}
      onSubmit={(event) => {
        event.preventDefault();
        onSave(draft);
      }}
    >
      <div className="relative before:pointer-events-none before:absolute before:-inset-x-[var(--space-300)] before:-inset-y-[7px] before:rounded-[var(--radius-200)] before:border-2 before:border-[var(--color-content-invert-primary)]">
        <p
          aria-hidden="true"
          className={`invisible whitespace-pre-wrap ${textClassName}`}
        >
          {`${draft} `}
        </p>
        <textarea
          ref={fieldRef}
          rows={1}
          aria-label={label}
          value={draft}
          maxLength={maxLength}
          onChange={(event) => setDraft(oneLine(event.target.value, maxLength))}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
            event.preventDefault();
            onSave(draft);
          }}
          className={`absolute inset-0 h-full w-full resize-none overflow-hidden bg-transparent p-0 outline-none ${textClassName}`}
        />
      </div>
      <Button
        type="submit"
        size="small"
        palette="inverse"
        className="absolute right-0 top-1/2 -translate-y-1/2"
      >
        {doneLabel}
      </Button>
    </form>
  );
}
