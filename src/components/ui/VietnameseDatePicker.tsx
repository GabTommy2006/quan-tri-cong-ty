"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { getMessages, type Locale } from "@/lib/i18n";

interface VietnameseDatePickerProps {
  id: string;
  value: string; // YYYY-MM-DD or ""
  min?: string; // YYYY-MM-DD
  max?: string; // YYYY-MM-DD
  disabled?: boolean;
  compact?: boolean;
  allowClear?: boolean;
  showYearMonthPicker?: boolean;
  lang?: Locale;
  onChange: (nextIsoDate: string) => void;
}

function parseIsoParts(iso: string): { year: number; month: number; day: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (match) {
    return {
      year: Number(match[1]),
      month: Number(match[2]) - 1,
      day: Number(match[3]),
    };
  }
  const now = new Date();
  return {
    year: now.getFullYear(),
    month: now.getMonth(),
    day: now.getDate(),
  };
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const y = String(year);
  const m = String(monthIndex + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDisplayDdMmYyyy(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return "DD/MM/YYYY";
  return `${match[3]}/${match[2]}/${match[1]}`;
}

interface PopoverCoords {
  top: number;
  left: number;
  openUpward: boolean;
}

export function VietnameseDatePicker({
  id,
  value,
  min,
  max,
  disabled = false,
  compact = false,
  allowClear = false,
  showYearMonthPicker = false,
  lang = "vi",
  onChange,
}: VietnameseDatePickerProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [pickerMode, setPickerMode] = useState<"DAYS" | "YEARS">("DAYS");
  const [coords, setCoords] = useState<PopoverCoords | null>(null);
  const t = getMessages(lang);

  const selected = parseIsoParts(value);
  const [viewYear, setViewYear] = useState(
    value ? selected.year : showYearMonthPicker ? 2000 : selected.year
  );
  const [viewMonth, setViewMonth] = useState(selected.month);

  useEffect(() => {
    if (!value) return;
    const next = parseIsoParts(value);
    setViewYear(next.year);
    setViewMonth(next.month);
  }, [value]);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const popoverWidth = 288; // w-72
    const estimatedHeight = 350;
    const gap = 8;
    const spaceBelow = window.innerHeight - rect.bottom - gap - 12;
    const spaceAbove = rect.top - gap - 12;
    const openUpward = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;
    const left = Math.max(
      12,
      Math.min(rect.left, window.innerWidth - popoverWidth - 12)
    );
    const top = openUpward ? rect.top - gap : rect.bottom + gap;

    setCoords({ top, left, openUpward });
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
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setIsOpen(false);
      setPickerMode("DAYS");
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
        setPickerMode("DAYS");
      }
    }
    function handleViewportChange(event: Event) {
      if (
        event.type === "scroll" &&
        popoverRef.current &&
        event.target instanceof Node &&
        popoverRef.current.contains(event.target)
      ) {
        return;
      }
      updatePosition();
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
    };
  }, [isOpen, updatePosition]);

  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const startOffset = (firstDayOfMonth.getDay() + 6) % 7;

    const cells: Array<{ day: number; iso: string } | null> = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({
        day,
        iso: toIsoDate(viewYear, viewMonth, day),
      });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const todayIso = useMemo(() => {
    const now = new Date();
    return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const yearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const list: number[] = [];
    for (let y = currentYear; y >= 1950; y--) {
      list.push(y);
    }
    return list;
  }, []);

  function goPrevMonth() {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function goNextMonth() {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  function handleSelectDay(iso: string) {
    if (min && iso < min) return;
    if (max && iso > max) return;
    onChange(iso);
    setIsOpen(false);
    setPickerMode("DAYS");
  }

  const hasValue = Boolean(value);

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        onClick={() => {
          setIsOpen((prev) => {
            if (prev) setPickerMode("DAYS");
            return !prev;
          });
        }}
        className={cn(
          "tabular-nums flex w-full items-center justify-between rounded-xl border bg-white text-left font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 dark:bg-surface-darkCanvas",
          compact ? "px-3.5 py-2.5 text-sm" : "px-4 py-3 text-base",
          hasValue
            ? "text-slate-900 dark:text-white"
            : "text-slate-400 dark:text-slate-500",
          isOpen
            ? "border-brand ring-2 ring-brand/20 dark:border-teal-500"
            : "border-slate-300 hover:border-slate-400 dark:border-slate-700 dark:hover:border-slate-600"
        )}
      >
        <span>{formatDisplayDdMmYyyy(value)}</span>
        <Calendar
          className={cn(
            "shrink-0 text-slate-500 dark:text-slate-400",
            compact ? "h-4 w-4" : "h-5 w-5"
          )}
        />
      </button>

      {isOpen && coords && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={popoverRef}
              role="dialog"
              aria-label="Date picker"
              style={{
                top: coords.top,
                left: coords.left,
                transform: coords.openUpward ? "translateY(-100%)" : undefined,
              }}
              className="fixed z-[60] w-72 rounded-2xl border border-surface-border bg-surface-card p-4 shadow-xl shadow-slate-900/15 dark:border-surface-darkBorder dark:bg-surface-darkCard dark:shadow-black/60"
            >
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={goPrevMonth}
                  aria-label="Previous month"
                  className="rounded-lg p-1.5 text-slate-600 transition-colors hover:bg-brand-tint hover:text-brand dark:text-slate-300 dark:hover:bg-brand-deep/60 dark:hover:text-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                {showYearMonthPicker ? (
                  <button
                    type="button"
                    onClick={() =>
                      setPickerMode((m) => (m === "DAYS" ? "YEARS" : "DAYS"))
                    }
                    className="tabular-nums inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-sm font-bold text-slate-900 transition-colors hover:bg-brand-soft hover:text-brand dark:text-white dark:hover:bg-brand-deep/60 dark:hover:text-teal-300"
                  >
                    <span>{t.calendar.monthLabel(viewMonth + 1, viewYear)}</span>
                    <ChevronDown
                      className={cn(
                        "h-3.5 w-3.5 transition-transform",
                        pickerMode === "YEARS" && "rotate-180"
                      )}
                    />
                  </button>
                ) : (
                  <span className="tabular-nums text-sm font-bold text-slate-900 dark:text-white">
                    {t.calendar.monthLabel(viewMonth + 1, viewYear)}
                  </span>
                )}

                <button
                  type="button"
                  onClick={goNextMonth}
                  aria-label="Next month"
                  className="rounded-lg p-1.5 text-slate-600 transition-colors hover:bg-brand-tint hover:text-brand dark:text-slate-300 dark:hover:bg-brand-deep/60 dark:hover:text-white"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {pickerMode === "YEARS" ? (
                <div className="mt-3 space-y-3">
                  {/* Chọn nhanh Tháng 1..12 */}
                  <div className="grid grid-cols-4 gap-1">
                    {Array.from({ length: 12 }, (_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setViewMonth(idx)}
                        className={cn(
                          "tabular-nums rounded-lg py-1.5 text-xs font-semibold transition-colors",
                          idx === viewMonth
                            ? "bg-brand text-white"
                            : "bg-surface-canvas text-slate-700 hover:bg-brand-tint hover:text-brand dark:bg-surface-darkCanvas dark:text-slate-300 dark:hover:bg-brand-deep/60"
                        )}
                      >
                        {lang === "en" ? `M${idx + 1}` : `Th ${idx + 1}`}
                      </button>
                    ))}
                  </div>

                  {/* Chọn nhanh Năm sinh */}
                  <div className="grid max-h-40 grid-cols-4 gap-1 overflow-y-auto border-t border-slate-100 pt-2.5 dark:border-slate-800">
                    {yearOptions.map((y) => (
                      <button
                        key={y}
                        type="button"
                        onClick={() => {
                          setViewYear(y);
                          setPickerMode("DAYS");
                        }}
                        className={cn(
                          "tabular-nums rounded-lg py-1.5 text-xs font-semibold transition-colors",
                          y === viewYear
                            ? "bg-surface-ink text-white dark:bg-brand"
                            : "text-slate-700 hover:bg-brand-tint hover:text-brand dark:text-slate-300 dark:hover:bg-brand-deep/60"
                        )}
                      >
                        {y}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  <div className="mt-3 grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate-400">
                    {t.calendar.weekdays.map((dayLabel) => (
                      <span key={dayLabel} className="py-1">
                        {dayLabel}
                      </span>
                    ))}
                  </div>

                  <div className="mt-1 grid grid-cols-7 gap-1">
                    {calendarDays.map((cell, idx) => {
                      if (!cell) {
                        return <span key={`empty-${idx}`} />;
                      }

                      const isDisabled = Boolean(
                        (min && cell.iso < min) || (max && cell.iso > max)
                      );
                      const isSelected = cell.iso === value;
                      const isToday = cell.iso === todayIso;

                      return (
                        <button
                          key={cell.iso}
                          type="button"
                          disabled={isDisabled}
                          onClick={() => handleSelectDay(cell.iso)}
                          className={cn(
                            "tabular-nums flex h-9 w-9 items-center justify-center rounded-lg text-sm font-medium transition-colors",
                            isSelected
                              ? "bg-brand font-bold text-white"
                              : isDisabled
                                ? "cursor-not-allowed text-slate-300 dark:text-slate-700"
                                : isToday
                                  ? "bg-brand-soft font-bold text-brand hover:bg-brand-tint dark:bg-brand-deep/50 dark:text-teal-300"
                                  : "text-slate-700 hover:bg-brand-tint hover:text-brand dark:text-slate-200 dark:hover:bg-brand-deep/60 dark:hover:text-white"
                          )}
                        >
                          {cell.day}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
                <span className="tabular-nums text-slate-400">DD/MM/YYYY</span>
                <div className="flex items-center gap-3">
                  {allowClear && hasValue ? (
                    <button
                      type="button"
                      onClick={() => {
                        onChange("");
                        setIsOpen(false);
                        setPickerMode("DAYS");
                      }}
                      className="font-semibold text-slate-500 hover:text-rose-600 dark:text-slate-400"
                    >
                      {lang === "en" ? "Clear" : "Xóa"}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    disabled={Boolean(
                      (min && todayIso < min) || (max && todayIso > max)
                    )}
                    onClick={() => handleSelectDay(todayIso)}
                    className="font-semibold text-brand hover:underline disabled:cursor-not-allowed disabled:text-slate-300 dark:text-teal-400 dark:disabled:text-slate-700"
                  >
                    {t.calendar.today}
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
