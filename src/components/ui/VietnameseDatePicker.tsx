"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { getMessages, type Locale } from "@/lib/i18n";

interface VietnameseDatePickerProps {
  id: string;
  value: string; // YYYY-MM-DD
  min?: string; // YYYY-MM-DD
  disabled?: boolean;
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

export function VietnameseDatePicker({
  id,
  value,
  min,
  disabled = false,
  lang = "vi",
  onChange,
}: VietnameseDatePickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const t = getMessages(lang);

  const selected = parseIsoParts(value);
  const [viewYear, setViewYear] = useState(selected.year);
  const [viewMonth, setViewMonth] = useState(selected.month);

  useEffect(() => {
    const next = parseIsoParts(value);
    setViewYear(next.year);
    setViewMonth(next.month);
  }, [value]);

  useEffect(() => {
    if (!isOpen) return;
    function handleOutsideClick(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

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
    onChange(iso);
    setIsOpen(false);
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        onClick={() => setIsOpen((prev) => !prev)}
        className={cn(
          "tabular-nums flex w-full items-center justify-between rounded-xl border bg-white px-4 py-3 text-base font-medium text-slate-900 transition-colors disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#111110] dark:text-white",
          isOpen
            ? "border-[#0F766E] ring-2 ring-[#0F766E]/20 dark:border-teal-500"
            : "border-slate-300 hover:border-slate-400 dark:border-slate-700 dark:hover:border-slate-600"
        )}
      >
        <span>{formatDisplayDdMmYyyy(value)}</span>
        <Calendar className="h-5 w-5 text-slate-500 dark:text-slate-400" />
      </button>

      {isOpen ? (
        <div
          role="dialog"
          aria-label="Date picker"
          className="absolute left-0 top-full z-40 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl shadow-slate-900/15 dark:border-slate-700 dark:bg-[#191918] dark:shadow-black/50"
        >
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="Previous month"
              className="rounded-lg p-1.5 text-slate-600 transition-colors hover:bg-[#CCFBF1] hover:text-[#0F766E] dark:text-slate-300 dark:hover:bg-[#134E4A]/60 dark:hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <span className="tabular-nums text-sm font-bold text-slate-900 dark:text-white">
              {t.calendar.monthLabel(viewMonth + 1, viewYear)}
            </span>

            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Next month"
              className="rounded-lg p-1.5 text-slate-600 transition-colors hover:bg-[#CCFBF1] hover:text-[#0F766E] dark:text-slate-300 dark:hover:bg-[#134E4A]/60 dark:hover:text-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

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

              const isDisabled = Boolean(min && cell.iso < min);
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
                      ? "bg-[#0F766E] font-bold text-white"
                      : isDisabled
                        ? "cursor-not-allowed text-slate-300 dark:text-slate-700"
                        : isToday
                          ? "bg-[#F0FDFA] font-bold text-[#0F766E] hover:bg-[#CCFBF1] dark:bg-[#134E4A]/50 dark:text-teal-300"
                          : "text-slate-700 hover:bg-[#CCFBF1] hover:text-[#0F766E] dark:text-slate-200 dark:hover:bg-[#134E4A]/60 dark:hover:text-white"
                  )}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
            <span className="tabular-nums text-slate-400">DD/MM/YYYY</span>
            <button
              type="button"
              disabled={Boolean(min && todayIso < min)}
              onClick={() => handleSelectDay(todayIso)}
              className="font-semibold text-[#0F766E] hover:underline disabled:cursor-not-allowed disabled:text-slate-300 dark:text-teal-400 dark:disabled:text-slate-700"
            >
              {t.calendar.today}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
