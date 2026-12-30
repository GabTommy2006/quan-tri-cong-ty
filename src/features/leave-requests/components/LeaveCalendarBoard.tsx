"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDateRangeVi } from "@/lib/format";
import {
  getMessages,
  translateDepartmentName,
  translateRoleName,
  type Locale,
} from "@/lib/i18n";
import type { LeaveRequestWithDetails } from "../types";
import { LeaveTypeBadge, RequestStatusBadge } from "./RequestStatusBadge";

interface LeaveCalendarBoardProps {
  requests: LeaveRequestWithDetails[];
  mode: "company" | "personal";
  lang?: Locale;
}

interface HoveredEventState {
  event: LeaveRequestWithDetails;
  top: number;
  left: number;
  openUpward: boolean;
}

interface SelectedDayState {
  iso: string;
  isWeekend: boolean;
  events: LeaveRequestWithDetails[];
}

function formatFullDateLabel(iso: string, lang: Locale): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const dow = date.getUTCDay();
  const weekdaysVi = [
    "Chủ nhật",
    "Thứ Hai",
    "Thứ Ba",
    "Thứ Tư",
    "Thứ Năm",
    "Thứ Sáu",
    "Thứ Bảy",
  ];
  const weekdaysEn = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];
  const dd = String(d).padStart(2, "0");
  const mm = String(m).padStart(2, "0");
  return lang === "en"
    ? `${weekdaysEn[dow]}, ${dd}/${mm}/${y}`
    : `${weekdaysVi[dow]}, ${dd}/${mm}/${y}`;
}

type CalendarStatusFilter = "ALL" | "APPROVED" | "PENDING";

function toIsoDate(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function getIsoString(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toISOString().slice(0, 10);
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export const LeaveCalendarBoard = memo(function LeaveCalendarBoard({
  requests,
  mode,
  lang = "vi",
}: LeaveCalendarBoardProps) {
  const t = getMessages(lang);
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [statusFilter, setStatusFilter] =
    useState<CalendarStatusFilter>("ALL");
  const [isMonthPickerOpen, setIsMonthPickerOpen] = useState(false);
  const [hovered, setHovered] = useState<HoveredEventState | null>(null);
  const [selectedDay, setSelectedDay] = useState<SelectedDayState | null>(null);
  const [isClosingDayModal, setIsClosingDayModal] = useState(false);
  const closeDayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function openDayModal(
    iso: string,
    isWeekend: boolean,
    events: LeaveRequestWithDetails[]
  ) {
    if (closeDayTimerRef.current) {
      clearTimeout(closeDayTimerRef.current);
      closeDayTimerRef.current = null;
    }
    setHovered(null);
    setIsClosingDayModal(false);
    setSelectedDay({ iso, isWeekend, events });
  }

  function closeDayModal() {
    if (isClosingDayModal) return;
    setIsClosingDayModal(true);
    if (closeDayTimerRef.current) clearTimeout(closeDayTimerRef.current);
    closeDayTimerRef.current = setTimeout(() => {
      setSelectedDay(null);
      setIsClosingDayModal(false);
      closeDayTimerRef.current = null;
    }, 180);
  }

  useEffect(() => {
    return () => {
      if (closeDayTimerRef.current) clearTimeout(closeDayTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!selectedDay) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") closeDayModal();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDay, isClosingDayModal]);

  const todayIso = toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());

  // Lọc đơn APPROVED & PENDING theo bộ lọc nhanh của lịch
  const scheduledRequests = useMemo(
    () =>
      requests.filter((req) => {
        if (req.status !== "APPROVED" && req.status !== "PENDING") return false;
        if (statusFilter !== "ALL" && req.status !== statusFilter) return false;
        return true;
      }),
    [requests, statusFilter]
  );

  // Ánh xạ từng ngày ISO (trong tháng đang xem) -> danh sách đơn rơi vào ngày đó + thống kê tháng
  const { dayEventsMap, monthRequestCount, monthWorkingDaysCount } =
    useMemo(() => {
      const map = new Map<string, LeaveRequestWithDetails[]>();
      const monthStart = toIsoDate(viewYear, viewMonth, 1);
      const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
      const monthEnd = toIsoDate(viewYear, viewMonth, daysInMonth);
      const seenRequestIds = new Set<string>();
      let workingDays = 0;

      for (const req of scheduledRequests) {
        const reqStart = getIsoString(req.startDate);
        const reqEnd = getIsoString(req.endDate);
        if (reqEnd < monthStart || reqStart > monthEnd) continue;

        seenRequestIds.add(req.id);
        const effectiveStart = reqStart > monthStart ? reqStart : monthStart;
        const effectiveEnd = reqEnd < monthEnd ? reqEnd : monthEnd;

        const cursor = new Date(`${effectiveStart}T00:00:00.000Z`);
        const endDate = new Date(`${effectiveEnd}T00:00:00.000Z`);

        while (cursor <= endDate) {
          const iso = cursor.toISOString().slice(0, 10);
          const list = map.get(iso) ?? [];
          list.push(req);
          map.set(iso, list);
          const dow = cursor.getUTCDay();
          if (dow !== 0 && dow !== 6) {
            workingDays++;
          }
          cursor.setUTCDate(cursor.getUTCDate() + 1);
        }
      }

      return {
        dayEventsMap: map,
        monthRequestCount: seenRequestIds.size,
        monthWorkingDaysCount: workingDays,
      };
    }, [scheduledRequests, viewYear, viewMonth]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const startOffset = (firstDay.getDay() + 6) % 7;

    const cells: Array<{
      day: number;
      iso: string;
      isWeekend: boolean;
      dayOfWeek: number;
    } | null> = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);

    for (let day = 1; day <= daysInMonth; day++) {
      const dow = new Date(viewYear, viewMonth, day).getDay();
      cells.push({
        day,
        iso: toIsoDate(viewYear, viewMonth, day),
        isWeekend: dow === 0 || dow === 6,
        dayOfWeek: dow,
      });
    }
    return cells;
  }, [viewYear, viewMonth]);

  function handleHoverEvent(
    ev: LeaveRequestWithDetails,
    el: HTMLAnchorElement
  ) {
    const rect = el.getBoundingClientRect();
    const popupWidth = 320;
    const estimatedHeight = 230;
    const gap = 10;
    const spaceBelow = window.innerHeight - rect.bottom - gap - 12;
    const spaceAbove = rect.top - gap - 12;
    const openUpward = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;
    const left = Math.max(
      12,
      Math.min(rect.left, window.innerWidth - popupWidth - 12)
    );
    const top = openUpward ? rect.top - gap : rect.bottom + gap;

    setHovered({ event: ev, top, left, openUpward });
  }

  function goPrevMonth() {
    setHovered(null);
    setIsMonthPickerOpen(false);
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function goNextMonth() {
    setHovered(null);
    setIsMonthPickerOpen(false);
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  function goToday() {
    setHovered(null);
    setIsMonthPickerOpen(false);
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
  }

  const hoveredCurrentStep = hovered?.event.approvalSteps.find(
    (s) => s.status === "CURRENT"
  );

  const yearChoices = [
    viewYear - 1,
    viewYear,
    viewYear + 1,
  ];

  return (
    <section className="surface-card space-y-5 p-6 sm:p-7">
      {/* Thanh tiêu đề + thống kê tháng + điều hướng tháng */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/70 pb-5 dark:border-slate-800">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-surface-ink text-white shadow-sm dark:bg-brand">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-950 dark:text-white">
              {mode === "company"
                ? t.monitor.calendarHeading
                : t.monitor.calendarPersonalHeading}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
              <span className="tabular-nums rounded-lg bg-surface-canvas px-2.5 py-0.5 font-bold text-slate-700 dark:bg-surface-darkMuted dark:text-slate-200">
                {monthRequestCount}{" "}
                {lang === "en" ? "requests" : "đợt nghỉ"}
              </span>
              <span className="tabular-nums rounded-lg bg-teal-50 px-2.5 py-0.5 font-bold text-brand dark:bg-brand-deep/50 dark:text-teal-300">
                {monthWorkingDaysCount} {t.requests.daysUnit}{" "}
                {lang === "en" ? "(excl. Sat/Sun)" : "(trừ T7, CN)"}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Bộ lọc nhanh trạng thái trên lịch */}
          <div className="inline-flex rounded-xl border border-slate-200/80 bg-surface-canvas p-1 dark:border-slate-800 dark:bg-surface-darkCanvas">
            {(
              [
                { key: "ALL" as const, label: t.requests.filters.ALL, dot: null },
                {
                  key: "APPROVED" as const,
                  label: t.requests.filters.APPROVED,
                  dot: "bg-emerald-500",
                },
                {
                  key: "PENDING" as const,
                  label: t.requests.filters.PENDING,
                  dot: "bg-amber-500",
                },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setStatusFilter(opt.key)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors",
                  statusFilter === opt.key
                    ? "bg-white text-slate-950 shadow-sm dark:bg-surface-darkCard dark:text-white"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
                )}
              >
                {opt.dot ? (
                  <span className={cn("h-2 w-2 rounded-full", opt.dot)} />
                ) : null}
                <span>{opt.label}</span>
              </button>
            ))}
          </div>

          {/* Điều hướng Tháng / Năm */}
          <div className="relative flex items-center gap-1.5">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="Previous month"
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition-colors hover:border-brand hover:text-brand dark:border-slate-700 dark:bg-surface-darkCanvas dark:text-slate-300"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsMonthPickerOpen((prev) => !prev)}
              className="tabular-nums inline-flex min-w-36 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-bold text-slate-950 transition-colors hover:border-brand hover:text-brand dark:border-slate-700 dark:bg-surface-darkCanvas dark:text-white"
            >
              <span>{t.calendar.monthLabel(viewMonth + 1, viewYear)}</span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 text-slate-400 transition-transform",
                  isMonthPickerOpen && "rotate-180 text-brand"
                )}
              />
            </button>

            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Next month"
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition-colors hover:border-brand hover:text-brand dark:border-slate-700 dark:bg-surface-darkCanvas dark:text-slate-300"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={goToday}
              className="ml-1 rounded-xl bg-surface-ink px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-brand dark:bg-brand dark:hover:bg-brand-hover"
            >
              {t.calendar.today}
            </button>

            {/* Popover chọn nhanh Tháng / Năm */}
            {isMonthPickerOpen ? (
              <div className="absolute right-0 top-full z-40 mt-2 w-64 space-y-3 rounded-2xl border border-surface-border bg-white p-4 shadow-xl dark:border-surface-darkBorder dark:bg-surface-darkCard">
                <div className="flex items-center justify-center gap-1.5">
                  {yearChoices.map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => setViewYear(yr)}
                      className={cn(
                        "tabular-nums rounded-lg px-3 py-1 text-xs font-bold transition-colors",
                        yr === viewYear
                          ? "bg-surface-ink text-white dark:bg-brand"
                          : "bg-surface-canvas text-slate-600 hover:bg-brand-tint dark:bg-surface-darkCanvas dark:text-slate-300"
                      )}
                    >
                      {yr}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {Array.from({ length: 12 }, (_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setViewMonth(idx);
                        setIsMonthPickerOpen(false);
                      }}
                      className={cn(
                        "tabular-nums rounded-lg py-1.5 text-xs font-semibold transition-colors",
                        idx === viewMonth
                          ? "bg-brand text-white"
                          : "bg-surface-canvas text-slate-700 hover:bg-brand-tint hover:text-brand dark:bg-surface-darkCanvas dark:text-slate-300 dark:hover:bg-brand-deep/50"
                      )}
                    >
                      {lang === "en" ? `M${idx + 1}` : `Th ${idx + 1}`}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Thanh chú giải trực quan (phân biệt rõ ngày làm việc vs cuối tuần T7, CN) */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
            {t.requests.filters.APPROVED}
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" />
            {t.requests.filters.PENDING}
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="h-2.5 w-2.5 rounded-sm border border-rose-300 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/60" />
            {lang === "en"
              ? "Sat / Sun (weekend — not deducted)"
              : "T7 / CN (cuối tuần — không trừ ngày phép)"}
          </span>
        </div>
        <span className="text-[11px] italic text-slate-400 dark:text-slate-500">
          {lang === "en"
            ? "Hover any entry to preview details"
            : "Di chuột vào từng mục để xem nhanh thông tin"}
        </span>
      </div>

      {/* Lưới 7 cột Thứ 2 -> Chủ nhật */}
      <div className="overflow-x-auto">
        <div className="min-w-[700px]">
          <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold uppercase tracking-wider">
            {t.calendar.weekdays.map((w, idx) => {
              const isWeekendCol = idx >= 5;
              return (
                <div
                  key={w}
                  className={cn(
                    "rounded-lg py-2",
                    isWeekendCol
                      ? "bg-rose-50/70 text-rose-600 dark:bg-rose-950/30 dark:text-rose-400"
                      : "bg-surface-canvas text-slate-600 dark:bg-surface-darkCanvas dark:text-slate-400"
                  )}
                >
                  {w}
                </div>
              );
            })}
          </div>

          <div className="mt-2 grid grid-cols-7 gap-2">
            {calendarCells.map((cell, idx) => {
              if (!cell) {
                return (
                  <div
                    key={`empty-${idx}`}
                    className="min-h-36 rounded-xl bg-transparent"
                  />
                );
              }

              const events = dayEventsMap.get(cell.iso) ?? [];
              const isToday = cell.iso === todayIso;

              return (
                <div
                  key={cell.iso}
                  className={cn(
                    "min-h-36 rounded-xl border p-3 transition-colors",
                    cell.isWeekend
                      ? "border-rose-200/60 bg-rose-50/35 dark:border-rose-950/60 dark:bg-rose-950/15"
                      : "border-surface-border bg-white dark:border-surface-darkBorder dark:bg-surface-darkCard",
                    isToday &&
                      "border-brand bg-brand-soft/40 ring-1 ring-brand/30 dark:border-teal-500 dark:bg-brand-deep/20"
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={cn(
                        "tabular-nums inline-flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold",
                        isToday
                          ? "bg-brand text-white shadow-sm"
                          : cell.isWeekend
                            ? "text-rose-500/80 dark:text-rose-400/80"
                            : "text-slate-700 dark:text-slate-300"
                      )}
                    >
                      {cell.day}
                    </span>

                    {isToday ? (
                      <span className="rounded-md bg-teal-100 px-1.5 py-0.5 text-[10px] font-bold text-brand dark:bg-brand-deep/70 dark:text-teal-300">
                        {t.calendar.today}
                      </span>
                    ) : cell.isWeekend ? (
                      <span className="text-[10px] font-semibold text-rose-400/80 dark:text-rose-500/70">
                        {cell.dayOfWeek === 6 ? "T7" : "CN"}
                      </span>
                    ) : null}
                  </div>

                  {events.length > 0 ? (
                    <div className="mt-2 space-y-1.5">
                      {events.slice(0, 3).map((ev) => (
                        <Link
                          key={ev.id}
                          href={`/requests/${ev.id}`}
                          onMouseEnter={(e) =>
                            handleHoverEvent(ev, e.currentTarget)
                          }
                          onMouseLeave={() => setHovered(null)}
                          className={cn(
                            "flex items-center gap-1.5 rounded-lg border-l-[3px] px-2 py-1 text-xs font-semibold transition-all hover:brightness-95 dark:hover:brightness-110",
                            ev.status === "APPROVED"
                              ? "border-l-emerald-500 bg-emerald-50/90 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200"
                              : "border-l-amber-500 bg-amber-50/90 text-amber-950 dark:bg-amber-950/70 dark:text-amber-200",
                            cell.isWeekend && "opacity-70"
                          )}
                        >
                          {mode === "company" ? (
                            <span className="flex h-4 w-4 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand text-[8px] font-bold text-white">
                              {ev.requester.avatarUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={ev.requester.avatarUrl}
                                  alt={ev.requester.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                getInitials(ev.requester.name)
                              )}
                            </span>
                          ) : null}
                          <span className="truncate">
                            {mode === "company"
                              ? ev.requester.name
                              : t.leaveTypes[ev.leaveType]}
                          </span>
                        </Link>
                      ))}
                      {events.length > 3 ? (
                        <button
                          type="button"
                          onClick={() =>
                            openDayModal(cell.iso, cell.isWeekend, events)
                          }
                          className="w-full rounded-lg bg-surface-canvas px-2 py-1 text-left text-[11px] font-bold text-brand transition-colors hover:bg-brand-tint active:scale-[0.98] dark:bg-surface-darkMuted dark:text-teal-300 dark:hover:bg-brand-deep/60"
                        >
                          +{events.length - 3}{" "}
                          {lang === "en" ? "more" : "đơn khác"}
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Hover Preview Popup khi di chuột vào lịch nghỉ */}
      {hovered && typeof document !== "undefined"
        ? createPortal(
            <div
              role="tooltip"
              style={{
                top: hovered.top,
                left: hovered.left,
                transform: hovered.openUpward ? "translateY(-100%)" : undefined,
              }}
              className="pointer-events-none fixed z-[60] w-80 space-y-3 rounded-2xl border border-surface-border bg-surface-card p-4 shadow-xl shadow-slate-900/15 dark:border-surface-darkBorder dark:bg-surface-darkCard dark:shadow-black/60"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand text-xs font-bold text-white">
                    {hovered.event.requester.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={hovered.event.requester.avatarUrl}
                        alt={hovered.event.requester.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      getInitials(hovered.event.requester.name)
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-950 dark:text-white">
                      {hovered.event.requester.name}
                    </p>
                    <p className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {translateRoleName(
                        hovered.event.requester.role.code,
                        hovered.event.requester.role.name,
                        lang
                      )}{" "}
                      ·{" "}
                      {translateDepartmentName(
                        hovered.event.requester.department.code,
                        hovered.event.requester.department.name,
                        lang
                      )}
                    </p>
                  </div>
                </div>
                <RequestStatusBadge status={hovered.event.status} lang={lang} />
              </div>

              <div className="space-y-1.5 rounded-xl bg-surface-canvas p-3 dark:bg-surface-darkCanvas">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="tabular-nums text-sm font-bold text-slate-950 dark:text-white">
                    {formatDateRangeVi(
                      hovered.event.startDate,
                      hovered.event.endDate
                    )}
                  </p>
                  <span className="tabular-nums rounded-md bg-white px-2 py-0.5 text-[11px] font-bold text-brand dark:bg-surface-darkCard dark:text-teal-300">
                    {hovered.event.totalDays} {t.requests.daysUnit}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <LeaveTypeBadge
                    leaveType={hovered.event.leaveType}
                    lang={lang}
                  />
                  <span className="tabular-nums rounded-md bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-500 dark:bg-surface-darkCard dark:text-slate-400">
                    v{hovered.event.workflow.version}
                  </span>
                </div>
              </div>

              <p className="line-clamp-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {hovered.event.reason}
              </p>

              {hoveredCurrentStep && hovered.event.status === "PENDING" ? (
                <p className="rounded-lg bg-brand-soft px-2.5 py-1.5 text-[11px] font-semibold text-brand dark:bg-brand-deep/40 dark:text-teal-300">
                  {t.monitor.currentlyAt}{" "}
                  {translateRoleName(
                    hoveredCurrentStep.approverRole.code,
                    hoveredCurrentStep.approverRole.name,
                    lang
                  )}
                </p>
              ) : null}

              <p className="border-t border-slate-200/70 pt-2 text-[11px] font-medium text-slate-400 dark:border-slate-800">
                {lang === "en"
                  ? "Click to view full timeline"
                  : "Bấm vào để mở trang chi tiết đơn"}
              </p>
            </div>,
            document.body
          )
        : null}

      {/* Popup xem danh sách đầy đủ toàn bộ người nghỉ trong cùng 1 ngày */}
      {selectedDay && typeof document !== "undefined"
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="calendar-day-modal-title"
              className={cn(
                "fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm",
                isClosingDayModal
                  ? "animate-modal-backdrop-out"
                  : "animate-modal-backdrop-in"
              )}
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) closeDayModal();
              }}
            >
              <div
                className={cn(
                  "surface-card flex max-h-[85vh] w-full max-w-xl flex-col p-6",
                  isClosingDayModal
                    ? "animate-modal-card-out"
                    : "animate-modal-card-in"
                )}
              >
                <div className="flex items-start justify-between gap-3 border-b border-slate-200/70 pb-4 dark:border-slate-800">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        id="calendar-day-modal-title"
                        className="text-lg font-bold text-slate-950 dark:text-white"
                      >
                        {formatFullDateLabel(selectedDay.iso, lang)}
                      </h3>
                      <span className="tabular-nums rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-brand dark:bg-brand-deep/60 dark:text-teal-300">
                        {selectedDay.events.length}{" "}
                        {lang === "en" ? "requests" : "đơn nghỉ"}
                      </span>
                      {selectedDay.isWeekend ? (
                        <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">
                          {lang === "en" ? "Weekend" : "Cuối tuần"}
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {lang === "en"
                        ? "Click any item below to open its full approval timeline."
                        : "Bấm vào từng đơn bên dưới để xem chi tiết luồng phê duyệt."}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={closeDayModal}
                    aria-label="Close"
                    className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 active:scale-95 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="mt-4 flex-1 space-y-2.5 overflow-y-auto pr-1">
                  {selectedDay.events.map((ev) => (
                    <Link
                      key={ev.id}
                      href={`/requests/${ev.id}`}
                      onClick={() => setSelectedDay(null)}
                      className="group flex items-center justify-between gap-3 rounded-xl border border-surface-border bg-surface-canvas/70 p-3.5 transition-all hover:border-brand hover:bg-white dark:border-surface-darkBorder dark:bg-surface-darkCanvas dark:hover:border-teal-500 dark:hover:bg-surface-darkCard"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand text-xs font-bold text-white">
                          {ev.requester.avatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={ev.requester.avatarUrl}
                              alt={ev.requester.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            getInitials(ev.requester.name)
                          )}
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-sm font-bold text-slate-950 dark:text-white">
                              {ev.requester.name}
                            </p>
                            <span className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
                              {translateDepartmentName(
                                ev.requester.department.code,
                                ev.requester.department.name,
                                lang
                              )}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 text-xs">
                            <LeaveTypeBadge
                              leaveType={ev.leaveType}
                              lang={lang}
                            />
                            <span className="tabular-nums font-semibold text-slate-700 dark:text-slate-300">
                              {formatDateRangeVi(ev.startDate, ev.endDate)} (
                              {ev.totalDays} {t.requests.daysUnit})
                            </span>
                            <span className="tabular-nums rounded-md bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-500 dark:bg-surface-darkMuted dark:text-slate-400">
                              {lang === "en"
                                ? `Flow v${ev.workflow.version}`
                                : `Quy trình v${ev.workflow.version}`}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <RequestStatusBadge status={ev.status} lang={lang} />
                        <ChevronRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-brand dark:group-hover:text-teal-300" />
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </section>
  );
});
