"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CustomSelectOption {
  value: string;
  label: string;
  badge?: string;
}

interface CustomSelectProps {
  value: string;
  options: CustomSelectOption[];
  onChange: (nextValue: string) => void;
  disabled?: boolean;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}

interface MenuCoords {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  openUpward: boolean;
}

export function CustomSelect({
  value,
  options,
  onChange,
  disabled = false,
  placeholder = "",
  ariaLabel,
  className,
}: CustomSelectProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const [coords, setCoords] = useState<MenuCoords | null>(null);

  const selectedIndex = options.findIndex((opt) => opt.value === value);
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : null;

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const viewportWidth = window.innerWidth;
    const gap = 8;
    const preferredMaxHeight = 256;
    const spaceBelow = viewportHeight - rect.bottom - gap - 12;
    const spaceAbove = rect.top - gap - 12;
    const openUpward = spaceBelow < 180 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(
      120,
      Math.min(preferredMaxHeight, openUpward ? spaceAbove : spaceBelow)
    );

    const width = Math.max(rect.width, 200);
    const left = Math.max(12, Math.min(rect.left, viewportWidth - width - 12));
    const top = openUpward ? rect.top - gap : rect.bottom + gap;

    setCoords({ top, left, width, maxHeight, openUpward });
  }, []);

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();
  }, [isOpen, updatePosition]);

  useEffect(() => {
    if (!isOpen) return;

    function handleOutsideClick(event: MouseEvent) {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setIsOpen(false);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus();
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        setHighlightedIndex((prev) =>
          options.length === 0 ? -1 : (prev + 1) % options.length
        );
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setHighlightedIndex((prev) =>
          options.length === 0
            ? -1
            : (prev - 1 + options.length) % options.length
        );
      } else if (event.key === "Enter" || event.key === " ") {
        if (highlightedIndex >= 0 && options[highlightedIndex]) {
          event.preventDefault();
          onChange(options[highlightedIndex].value);
          setIsOpen(false);
          triggerRef.current?.focus();
        }
      }
    }

    function handleViewportChange(event: Event) {
      if (
        event.type === "scroll" &&
        menuRef.current &&
        event.target instanceof Node &&
        menuRef.current.contains(event.target)
      ) {
        return;
      }
      updatePosition();
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
    };
  }, [isOpen, highlightedIndex, options, onChange, updatePosition]);

  function toggleOpen() {
    if (disabled) return;
    setIsOpen((prev) => {
      const next = !prev;
      if (next) {
        setHighlightedIndex(selectedIndex >= 0 ? selectedIndex : 0);
      }
      return next;
    });
  }

  function handleSelect(nextValue: string) {
    onChange(nextValue);
    setIsOpen(false);
    triggerRef.current?.focus();
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={toggleOpen}
        className={cn(
          "flex w-full items-center justify-between gap-2 rounded-xl border bg-white px-3.5 py-2.5 text-left text-sm text-surface-ink transition-colors disabled:cursor-not-allowed disabled:opacity-60 dark:bg-surface-darkCanvas dark:text-surface-darkInk",
          isOpen
            ? "border-brand ring-2 ring-brand/20 dark:border-brand-accent dark:ring-brand-accent/25"
            : "border-slate-300 hover:border-slate-400 dark:border-slate-700 dark:hover:border-slate-600",
          className
        )}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2">
          <span
            className={cn(
              "truncate font-medium",
              !selectedOption && "text-slate-400 dark:text-slate-500"
            )}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          {selectedOption?.badge ? (
            <span className="tabular-nums shrink-0 rounded-md bg-surface-canvas px-1.5 py-0.5 text-[11px] font-bold text-surface-mutedText dark:bg-surface-darkMuted dark:text-surface-darkMutedText">
              {selectedOption.badge}
            </span>
          ) : null}
        </span>

        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-slate-500 transition-transform duration-150 dark:text-slate-400",
            isOpen && "rotate-180 text-brand dark:text-brand-accent"
          )}
        />
      </button>

      {isOpen && coords && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={menuRef}
              role="listbox"
              aria-label={ariaLabel}
              style={{
                top: coords.top,
                left: coords.left,
                width: coords.width,
                transform: coords.openUpward ? "translateY(-100%)" : undefined,
              }}
              className="fixed z-50 overflow-hidden rounded-2xl border border-surface-border bg-surface-card p-1.5 shadow-xl shadow-surface-ink/12 dark:border-surface-darkBorder dark:bg-surface-darkCard dark:shadow-black/60"
            >
              <div
                style={{ maxHeight: coords.maxHeight }}
                className="space-y-0.5 overflow-y-auto"
              >
                {options.map((option, index) => {
                  const isSelected = option.value === value;
                  const isHighlighted = index === highlightedIndex;
                  return (
                    <button
                      key={option.value || "__empty__"}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setHighlightedIndex(index)}
                      onClick={() => handleSelect(option.value)}
                      className={cn(
                        "flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition-colors",
                        isSelected
                          ? "bg-brand-soft font-semibold text-brand dark:bg-brand-deep/60 dark:text-brand-light"
                          : isHighlighted
                            ? "bg-surface-canvas text-surface-ink dark:bg-surface-darkMuted dark:text-surface-darkInk"
                            : "text-surface-ink hover:bg-surface-canvas dark:text-surface-darkInk dark:hover:bg-surface-darkMuted"
                      )}
                    >
                      <span className="truncate">{option.label}</span>
                      <span className="flex shrink-0 items-center gap-2">
                        {option.badge ? (
                          <span
                            className={cn(
                              "tabular-nums rounded-md px-1.5 py-0.5 text-[11px] font-bold",
                              isSelected
                                ? "bg-brand-tint text-brand dark:bg-brand/40 dark:text-brand-muted"
                                : "bg-surface-canvas text-surface-mutedText dark:bg-surface-darkBorder dark:text-surface-darkMutedText"
                            )}
                          >
                            {option.badge}
                          </span>
                        ) : null}
                        {isSelected ? (
                          <Check className="h-4 w-4 text-brand dark:text-brand-accent" />
                        ) : null}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
