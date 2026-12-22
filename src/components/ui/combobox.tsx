"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";

import { GAZETTEER_INPUT_CLASS } from "./input";

const DEFAULT_COMBOBOX_INPUT_CLASS = `${GAZETTEER_INPUT_CLASS} h-12 px-4 py-2.5`;
const DEFAULT_COMBOBOX_LISTBOX_CLASS =
  "absolute left-0 right-0 z-[var(--z-popover-dropdown)] mt-1.5 w-full max-h-72 overflow-y-auto rounded-[4px] border border-border bg-surface divide-y divide-border";
const DEFAULT_COMBOBOX_OPTION_CLASS =
  "min-h-[var(--touch-target-min)] px-4 py-2.5 cursor-pointer transition-colors duration-150 hover:bg-surface-alt";
const DEFAULT_COMBOBOX_ACTIVE_OPTION_CLASS = "bg-surface-alt";

export type ComboboxNavKey = "ArrowDown" | "ArrowUp" | "Home" | "End";

/**
 * Pure keyboard-navigation state transition for a combobox listbox.
 * Returns `-1` when there are no selectable items.
 */
export function nextComboboxIndex(
  currentIndex: number,
  itemCount: number,
  key: ComboboxNavKey,
): number {
  if (itemCount <= 0) return -1;
  switch (key) {
    case "ArrowDown":
      return currentIndex < 0 ? 0 : (currentIndex + 1) % itemCount;
    case "ArrowUp":
      return currentIndex <= 0 ? itemCount - 1 : currentIndex - 1;
    case "Home":
      return 0;
    case "End":
      return itemCount - 1;
  }
}

export interface ComboboxProps<T> {
  id: string;
  value: string;
  onValueChange: (value: string) => void;
  items: T[];
  getItemKey: (item: T) => string;
  renderItem: (item: T, state: { active: boolean }) => ReactNode;
  onSelect: (item: T) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  loading?: boolean;
  loadingText?: string;
  emptyText?: string;
  placeholder?: string;
  required?: boolean;
  ariaLabel?: string;
  listboxLabel?: string;
  leadingIcon?: ReactNode;
  className?: string;
  inputClassName?: string;
  inputStyle?: CSSProperties;
  listboxClassName?: string;
  listboxStyle?: CSSProperties;
  optionClassName?: string;
  activeOptionClassName?: string;
  optionStyle?: CSSProperties;
}

/**
 * Accessible combobox primitive modeled on `Omnibox` with full WAI-ARIA 1.2
 * semantics (`role="combobox"`, `aria-expanded`, `aria-controls`,
 * `aria-activedescendant`) and ArrowDown, ArrowUp, Home, End, Enter, and Escape
 * keyboard handling.
 */
export function Combobox<T>({
  id,
  value,
  onValueChange,
  items,
  getItemKey,
  renderItem,
  onSelect,
  open,
  onOpenChange,
  loading = false,
  loadingText = "Searching…",
  emptyText,
  placeholder,
  required = false,
  ariaLabel,
  listboxLabel = "Suggestions",
  leadingIcon,
  className,
  inputClassName,
  inputStyle,
  listboxClassName,
  listboxStyle,
  optionClassName,
  activeOptionClassName,
  optionStyle,
}: ComboboxProps<T>) {
  const listboxId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(-1);

  const showPopup = open && (loading || items.length > 0 || Boolean(emptyText));
  const resolvedActiveIndex =
    showPopup && activeIndex >= 0 && activeIndex < items.length
      ? activeIndex
      : -1;
  const activeOptionId =
    resolvedActiveIndex >= 0
      ? `${listboxId}-option-${resolvedActiveIndex}`
      : undefined;

  // Close popup when clicking outside the combobox container.
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        onOpenChange(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [onOpenChange]);

  // Keep keyboard-focused option scrolled into view within the listbox.
  useEffect(() => {
    if (!activeOptionId) return;
    const el = document.getElementById(activeOptionId);
    if (el && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({ block: "nearest" });
    }
  }, [activeOptionId]);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      if (open) {
        e.preventDefault();
        onOpenChange(false);
        setActiveIndex(-1);
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        onOpenChange(true);
        setActiveIndex(nextComboboxIndex(-1, items.length, "ArrowDown"));
      } else {
        setActiveIndex((prev) =>
          nextComboboxIndex(prev, items.length, "ArrowDown"),
        );
      }
      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        onOpenChange(true);
        setActiveIndex(nextComboboxIndex(-1, items.length, "ArrowUp"));
      } else {
        setActiveIndex((prev) =>
          nextComboboxIndex(prev, items.length, "ArrowUp"),
        );
      }
      return;
    }

    if (e.key === "Home" && showPopup && items.length > 0) {
      e.preventDefault();
      setActiveIndex(
        nextComboboxIndex(resolvedActiveIndex, items.length, "Home"),
      );
      return;
    }

    if (e.key === "End" && showPopup && items.length > 0) {
      e.preventDefault();
      setActiveIndex(
        nextComboboxIndex(resolvedActiveIndex, items.length, "End"),
      );
      return;
    }

    if (e.key === "Enter" && showPopup && resolvedActiveIndex >= 0) {
      const selected = items[resolvedActiveIndex];
      if (selected) {
        e.preventDefault();
        onSelect(selected);
        onOpenChange(false);
        setActiveIndex(-1);
      }
    }
  };

  const resolvedInputClass = [
    DEFAULT_COMBOBOX_INPUT_CLASS,
    leadingIcon ? "pl-10" : undefined,
    inputClassName,
  ]
    .filter(Boolean)
    .join(" ");

  const resolvedListboxClass = [
    DEFAULT_COMBOBOX_LISTBOX_CLASS,
    listboxClassName,
  ]
    .filter(Boolean)
    .join(" ");

  const resolvedOptionClass = [DEFAULT_COMBOBOX_OPTION_CLASS, optionClassName]
    .filter(Boolean)
    .join(" ");

  const resolvedActiveOptionClass = [
    DEFAULT_COMBOBOX_ACTIVE_OPTION_CLASS,
    activeOptionClassName,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={className ? `relative ${className}` : "relative"}
      ref={wrapRef}
    >
      <div className="relative">
        {leadingIcon}
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={showPopup}
          aria-controls={listboxId}
          aria-activedescendant={activeOptionId}
          aria-autocomplete="list"
          aria-label={ariaLabel}
          autoComplete="off"
          spellCheck={false}
          value={value}
          onFocus={() => onOpenChange(true)}
          onChange={(e) => {
            onValueChange(e.target.value);
            onOpenChange(true);
            setActiveIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          required={required}
          className={resolvedInputClass}
          style={inputStyle}
        />
      </div>

      {showPopup ? (
        <div
          id={listboxId}
          role="listbox"
          aria-label={listboxLabel}
          className={resolvedListboxClass}
          style={listboxStyle}
        >
          {loading ? (
            <div role="status" className="px-4 py-2.5 text-sm text-text-muted">
              {loadingText}
            </div>
          ) : items.length > 0 ? (
            items.map((item, index) => {
              const active = index === resolvedActiveIndex;
              const optClass = [
                resolvedOptionClass,
                active ? resolvedActiveOptionClass : undefined,
              ]
                .filter(Boolean)
                .join(" ");
              return (
                <div
                  key={getItemKey(item)}
                  id={`${listboxId}-option-${index}`}
                  role="option"
                  aria-selected={active}
                  data-active={active ? "true" : undefined}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onSelect(item);
                    onOpenChange(false);
                    setActiveIndex(-1);
                  }}
                  className={optClass}
                  style={optionStyle}
                >
                  {renderItem(item, { active })}
                </div>
              );
            })
          ) : emptyText ? (
            <div role="status" className="px-4 py-2.5 text-sm text-text-muted">
              {emptyText}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
