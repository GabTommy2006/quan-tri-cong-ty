"use client";

import { useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import type { LeaveType } from "@prisma/client";
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  FileText,
  Inbox,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDateRangeVi } from "@/lib/format";
import { getMessages, translateRoleName, type Locale } from "@/lib/i18n";
import { ApprovalStepperCompact } from "@/features/workflow/components/ApprovalStepper";
import {
  getApprovedLeavePhase,
  getCardActionDateLabel,
  sortApprovedByLeaveDate,
  sortClosedByProcessedDate,
  sortPendingByLeaveDate,
} from "../kanban-utils";
import type { LeaveRequestWithDetails } from "../types";
import { LeaveCalendarBoard } from "./LeaveCalendarBoard";
import { LeaveTypeBadge, RequestStatusBadge } from "./RequestStatusBadge";

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const INITIAL_VISIBLE_PER_COLUMN = 5;

const LEAVE_TYPES: LeaveType[] = ["ANNUAL", "SICK", "PERSONAL"];

function isWithinRecent30Days(req: LeaveRequestWithDetails): boolean {
  const ref = req.completedAt ?? req.updatedAt ?? req.createdAt;
  const refTime =
    typeof ref === "string" ? new Date(ref).getTime() : ref.getTime();
  return Date.now() - refTime <= THIRTY_DAYS_MS;
}

function toIsoDate(value: Date | string): string {
  return typeof value === "string"
    ? value.slice(0, 10)
    : value.toISOString().slice(0, 10);
}

function buildResubmitHref(req: LeaveRequestWithDetails): string {
  return `/requests/new?${new URLSearchParams({
    leaveType: req.leaveType,
    startDate: toIsoDate(req.startDate),
    endDate: toIsoDate(req.endDate),
    reason: req.reason,
  }).toString()}`;
}

function getPendingUrgency(
  req: LeaveRequestWithDetails,
  lang: Locale
): { label: string; tone: "urgent" | "aging" } | null {
  if (req.status !== "PENDING") return null;

  const now = new Date();
  const todayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();

  const startRaw =
    typeof req.startDate === "string" ? new Date(req.startDate) : req.startDate;
  const startDay = new Date(
    startRaw.getUTCFullYear(),
    startRaw.getUTCMonth(),
    startRaw.getUTCDate()
  ).getTime();

  const daysUntilStart = Math.round((startDay - todayStart) / DAY_MS);

  if (daysUntilStart <= 0) {
    return {
      label: lang === "en" ? "Starts today / overdue" : "Tới hạn nghỉ",
      tone: "urgent",
    };
  }
  if (daysUntilStart <= 2) {
    return {
      label:
        lang === "en"
          ? `Starts in ${daysUntilStart}d`
          : `Nghỉ sau ${daysUntilStart} ngày`,
      tone: "urgent",
    };
  }

  const createdRaw =
    typeof req.createdAt === "string" ? new Date(req.createdAt) : req.createdAt;
  const waitingDays = Math.floor((Date.now() - createdRaw.getTime()) / DAY_MS);
  if (waitingDays >= 2) {
    return {
      label:
        lang === "en"
          ? `Waiting ${waitingDays}d`
          : `Chờ ${waitingDays} ngày`,
      tone: "aging",
    };
  }

  return null;
}

export function MyRequestsTable({
  requests,
  lang = "vi",
}: {
  requests: LeaveRequestWithDetails[];
  lang?: Locale;
}) {
  const t = getMessages(lang);
  const [leaveTypeFilter, setLeaveTypeFilter] = useState<"ALL" | LeaveType>(
    "ALL"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [timeScope, setTimeScope] = useState<"RECENT_30D" | "ALL">(
    "RECENT_30D"
  );
  const [expandedCols, setExpandedCols] = useState<Record<string, boolean>>({});

  const filteredRequests = useMemo(() => {
    const keyword = deferredSearchQuery.trim().toLowerCase();
    return requests.filter((req) => {
      if (leaveTypeFilter !== "ALL" && req.leaveType !== leaveTypeFilter) {
        return false;
      }
      if (keyword) {
        const haystack = [
          req.reason,
          formatDateRangeVi(req.startDate, req.endDate),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(keyword)) return false;
      }
      return true;
    });
  }, [requests, leaveTypeFilter, deferredSearchQuery]);

  const { columns, archivedCount } = useMemo(() => {
    const pending: LeaveRequestWithDetails[] = [];
    const approved: LeaveRequestWithDetails[] = [];
    const closed: LeaveRequestWithDetails[] = [];
    let archived = 0;

    for (const req of filteredRequests) {
      if (req.status === "PENDING") {
        pending.push(req);
      } else {
        if (timeScope === "RECENT_30D" && !isWithinRecent30Days(req)) {
          archived++;
          continue;
        }
        if (req.status === "APPROVED") approved.push(req);
        else closed.push(req);
      }
    }

    return {
      archivedCount: archived,
      columns: [
        {
          key: "PENDING" as const,
          title: t.requests.filters.PENDING,
          subtitle:
            lang === "en"
              ? "Sorted by soonest leave date first"
              : "Ưu tiên ngày sắp nghỉ lên trước",
          dotClass: "bg-amber-500",
          headerAccent: "border-t-amber-500",
          countClass:
            "bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300",
          items: sortPendingByLeaveDate(pending),
        },
        {
          key: "APPROVED" as const,
          title: t.requests.filters.APPROVED,
          subtitle:
            lang === "en"
              ? "Upcoming leave on top, completed below"
              : "Đang / sắp nghỉ lên trên, đã xong xuống dưới",
          dotClass: "bg-emerald-500",
          headerAccent: "border-t-emerald-500",
          countClass:
            "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300",
          items: sortApprovedByLeaveDate(approved),
        },
        {
          key: "CLOSED" as const,
          title: t.monitor.stats.rejected,
          subtitle:
            lang === "en"
              ? "Can be reused to resubmit quickly"
              : "Có thể dùng lại mẫu để nộp lại nhanh",
          dotClass: "bg-rose-500",
          headerAccent: "border-t-rose-500",
          countClass:
            "bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300",
          items: sortClosedByProcessedDate(closed),
        },
      ],
    };
  }, [filteredRequests, timeScope, t.monitor.stats.rejected, t.requests.filters, lang]);

  const hasActiveFilters =
    leaveTypeFilter !== "ALL" || searchQuery.trim().length > 0;

  if (requests.length === 0) {
    return (
      <div className="surface-card flex flex-col items-center justify-center px-8 py-20 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-brand-deep/50 dark:text-teal-300">
          <FileText className="h-7 w-7" />
        </div>
        <p className="mt-5 text-lg font-bold text-slate-950 dark:text-white">
          {t.requests.emptyTitle}
        </p>
        <Link
          href="/requests/new"
          className="mt-6 inline-flex items-center gap-2.5 rounded-xl bg-surface-ink px-6 py-3.5 text-[15px] font-semibold text-white shadow-md shadow-slate-900/15 transition-all duration-150 hover:bg-brand hover:shadow-lg dark:bg-brand dark:hover:bg-brand-hover"
        >
          <Plus className="h-5 w-5" />
          <span>{t.requests.newButton}</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {/* Thanh điều khiển đồng bộ với trang Giám sát công ty */}
      <div className="surface-card flex flex-wrap items-center justify-between gap-3 p-4 sm:px-5">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          {/* Ô tìm nhanh theo lý do hoặc ngày */}
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                lang === "en"
                  ? "Search by reason or date..."
                  : "Tìm theo lý do hoặc ngày nghỉ..."
              }
              className="w-full rounded-xl border border-slate-200/90 bg-surface-canvas/75 py-2 pl-9 pr-8 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-brand focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-surface-darkCanvas dark:text-white dark:placeholder:text-slate-500 dark:focus:border-teal-500 dark:focus:bg-surface-darkCard"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          {/* Lọc loại phép */}
          <div className="inline-flex flex-wrap items-center rounded-xl border border-slate-200/80 bg-surface-canvas p-1 dark:border-slate-800 dark:bg-surface-darkCanvas">
            <button
              type="button"
              onClick={() => setLeaveTypeFilter("ALL")}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-bold transition-colors",
                leaveTypeFilter === "ALL"
                  ? "bg-surface-ink text-white shadow-sm dark:bg-brand"
                  : "text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
              )}
            >
              {lang === "en" ? "All types" : "Tất cả loại"}
            </button>
            {LEAVE_TYPES.map((lt) => (
              <button
                key={lt}
                type="button"
                onClick={() => setLeaveTypeFilter(lt)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-bold transition-colors",
                  leaveTypeFilter === lt
                    ? "bg-surface-ink text-white shadow-sm dark:bg-brand"
                    : "text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
                )}
              >
                {t.leaveTypes[lt]}
              </button>
            ))}
          </div>

          {hasActiveFilters ? (
            <button
              type="button"
              onClick={() => {
                setLeaveTypeFilter("ALL");
                setSearchQuery("");
              }}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
            >
              <X className="h-3.5 w-3.5" />
              <span>{lang === "en" ? "Reset" : "Xóa lọc"}</span>
            </button>
          ) : null}
        </div>

        {/* Khung thời gian + Tổng số đơn */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-slate-200/80 bg-surface-canvas p-1 dark:border-slate-800 dark:bg-surface-darkCanvas">
            <button
              type="button"
              onClick={() => setTimeScope("RECENT_30D")}
              className={cn(
                "rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors",
                timeScope === "RECENT_30D"
                  ? "bg-brand text-white shadow-sm"
                  : "text-slate-600 hover:text-brand dark:text-slate-300"
              )}
            >
              {t.monitor.recent30Days}
            </button>
            <button
              type="button"
              onClick={() => setTimeScope("ALL")}
              className={cn(
                "rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors",
                timeScope === "ALL"
                  ? "bg-brand text-white shadow-sm"
                  : "text-slate-600 hover:text-brand dark:text-slate-300"
              )}
            >
              {t.monitor.allTime}
            </button>
          </div>

          <span className="tabular-nums rounded-xl bg-teal-50 px-3.5 py-2 text-xs font-bold text-brand dark:bg-brand-deep/50 dark:text-teal-300">
            {t.monitor.stats.total}: {filteredRequests.length}
          </span>
        </div>
      </div>

      {archivedCount > 0 ? (
        <p className="px-1 text-sm font-medium text-slate-500 dark:text-slate-400">
          {t.monitor.archivedNotice(archivedCount)}
        </p>
      ) : null}

      {/* Bảng Kanban 3 cột rộng thoáng, đồng đều */}
      <div className="grid items-stretch gap-6 xl:grid-cols-3">
        {columns.map((col) => {
          const isExpanded = Boolean(expandedCols[col.key]);
          const hiddenCount = Math.max(
            0,
            col.items.length - INITIAL_VISIBLE_PER_COLUMN
          );
          const visibleItems = isExpanded
            ? col.items
            : col.items.slice(0, INITIAL_VISIBLE_PER_COLUMN);

          return (
            <section
              key={col.key}
              className={cn(
                "flex min-h-[340px] flex-col rounded-2xl border border-surface-border border-t-4 bg-surface-canvas/80 p-5 dark:border-surface-darkBorder dark:bg-surface-darkSubtle/85",
                col.headerAccent
              )}
            >
              {/* Header cột + mô tả ngắn */}
              <div className="mb-4 flex items-start justify-between gap-2 border-b border-slate-200/70 pb-3.5 dark:border-slate-800">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2.5">
                    <span className={cn("h-3 w-3 rounded-full", col.dotClass)} />
                    <h2 className="text-base font-bold text-slate-950 dark:text-white">
                      {col.title}
                    </h2>
                  </div>
                  <p className="pl-5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    {col.subtitle}
                  </p>
                </div>
                <span
                  className={cn(
                    "tabular-nums shrink-0 rounded-full px-3 py-0.5 text-sm font-bold",
                    col.countClass
                  )}
                >
                  {col.items.length}
                </span>
              </div>

              {col.items.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300/80 bg-white/55 px-6 py-14 text-center dark:border-slate-800 dark:bg-surface-darkCard/40">
                  <Inbox className="h-7 w-7 text-slate-400 dark:text-slate-600" />
                  <p className="mt-3 text-sm font-medium text-slate-400 dark:text-slate-500">
                    {t.requests.emptyFilter}
                  </p>
                </div>
              ) : (
                <div className="flex flex-1 flex-col justify-between gap-4">
                  <div className="space-y-4">
                    {visibleItems.map((req) => {
                      const currentStep = req.approvalSteps.find(
                        (s) => s.status === "CURRENT"
                      );
                      const approvedStepsCount = req.approvalSteps.filter(
                        (s) => s.status === "APPROVED"
                      ).length;
                      const canEditCard =
                        req.status === "PENDING" && approvedStepsCount === 0;
                      const urgency = getPendingUrgency(req, lang);
                      const leavePhase = getApprovedLeavePhase(req, lang);
                      const actionDateLabel = getCardActionDateLabel(req, lang);

                      return (
                        <article
                          key={req.id}
                          className="surface-card-interactive group flex flex-col gap-3.5 p-5"
                        >
                          {/* Phần trên bấm vào xem chi tiết */}
                          <Link
                            href={`/requests/${req.id}`}
                            className="block space-y-3"
                          >
                            {/* Badges trạng thái / có thể sửa / cảnh báo gấp */}
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <LeaveTypeBadge
                                  leaveType={req.leaveType}
                                  lang={lang}
                                />
                                <span
                                  title={
                                    lang === "en"
                                      ? `Workflow version v${req.workflow.version} locked at submission`
                                      : `Phiên bản quy trình v${req.workflow.version} áp dụng tại thời điểm nộp đơn`
                                  }
                                  className="tabular-nums rounded-md bg-surface-canvas px-2 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-surface-darkMuted dark:text-slate-300"
                                >
                                  {lang === "en"
                                    ? `Flow v${req.workflow.version}`
                                    : `Quy trình v${req.workflow.version}`}
                                </span>
                                {col.key === "CLOSED" ? (
                                  <RequestStatusBadge
                                    status={req.status}
                                    lang={lang}
                                  />
                                ) : null}
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5">
                                {leavePhase ? (
                                  <span
                                    className={cn(
                                      "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                                      leavePhase.className
                                    )}
                                  >
                                    {leavePhase.label}
                                  </span>
                                ) : null}

                                {canEditCard ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-brand dark:bg-brand-deep/50 dark:text-teal-300">
                                    <Pencil className="h-2.5 w-2.5" />
                                    <span>
                                      {lang === "en" ? "Editable" : "Có thể sửa"}
                                    </span>
                                  </span>
                                ) : null}

                                {urgency ? (
                                  <span
                                    className={cn(
                                      "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                                      urgency.tone === "urgent"
                                        ? "bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300"
                                        : "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                                    )}
                                  >
                                    {urgency.tone === "urgent" ? (
                                      <AlertTriangle className="h-3 w-3" />
                                    ) : (
                                      <Clock className="h-3 w-3" />
                                    )}
                                    <span>{urgency.label}</span>
                                  </span>
                                ) : null}
                              </div>
                            </div>

                            {/* Khối ngày nghỉ nổi bật + ngày nộp/duyệt */}
                            <div className="space-y-1.5 rounded-xl bg-surface-canvas/75 p-3 dark:bg-surface-darkCanvas">
                              <div className="flex items-baseline justify-between gap-2">
                                <p className="tabular-nums text-base font-bold text-slate-950 dark:text-white">
                                  {formatDateRangeVi(req.startDate, req.endDate)}
                                </p>
                                <span className="tabular-nums shrink-0 rounded-lg bg-white px-2.5 py-0.5 text-xs font-bold text-slate-800 shadow-sm dark:bg-surface-darkCard dark:text-slate-200">
                                  {req.totalDays} {t.requests.daysUnit}
                                </span>
                              </div>
                              <p className="tabular-nums text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                {actionDateLabel}
                              </p>
                            </div>

                            <p className="line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                              {req.reason}
                            </p>

                            {currentStep && req.status === "PENDING" ? (
                              <div className="flex items-center justify-between gap-2 rounded-xl bg-brand-soft px-3 py-2 text-xs font-semibold text-brand dark:bg-brand-deep/40 dark:text-teal-300">
                                <span className="truncate">
                                  {t.monitor.currentlyAt}{" "}
                                  {translateRoleName(
                                    currentStep.approverRole.code,
                                    currentStep.approverRole.name,
                                    lang
                                  )}
                                </span>
                                <span className="tabular-nums shrink-0 rounded-md bg-white/80 px-1.5 py-0.5 text-[10px] font-bold text-teal-800 dark:bg-surface-darkCanvas/70 dark:text-teal-200">
                                  {approvedStepsCount}/{req.approvalSteps.length}
                                </span>
                              </div>
                            ) : null}
                          </Link>

                          {/* Footer: Tiến độ + Thao tác nhanh */}
                          <div className="flex items-center justify-between gap-2 border-t border-slate-200/70 pt-3.5 dark:border-slate-800">
                            <ApprovalStepperCompact steps={req.approvalSteps} />

                            <div className="flex items-center gap-2">
                              {col.key === "CLOSED" ? (
                                <Link
                                  href={buildResubmitHref(req)}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-surface-ink px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-brand dark:bg-brand dark:hover:bg-brand-hover"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                  <span>
                                    {lang === "en" ? "Resubmit" : "Nộp lại"}
                                  </span>
                                </Link>
                              ) : null}

                              <Link
                                href={`/requests/${req.id}`}
                                aria-label="View details"
                                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                              >
                                <span>
                                  {lang === "en" ? "Details" : "Chi tiết"}
                                </span>
                                <ChevronRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                              </Link>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  {/* Nút Xem thêm / Thu gọn chống kéo dài cột */}
                  {hiddenCount > 0 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedCols((prev) => ({
                          ...prev,
                          [col.key]: !prev[col.key],
                        }))
                      }
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white/85 px-4 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:border-brand hover:text-brand dark:border-slate-800 dark:bg-surface-darkCard dark:text-slate-200 dark:hover:border-teal-500 dark:hover:text-teal-300"
                    >
                      {isExpanded ? (
                        <>
                          <ChevronUp className="h-4 w-4" />
                          <span>
                            {lang === "en" ? "Show less" : "Thu gọn danh sách"}
                          </span>
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-4 w-4" />
                          <span>
                            {lang === "en"
                              ? `Show ${hiddenCount} more`
                              : `Xem thêm +${hiddenCount} đơn`}
                          </span>
                        </>
                      )}
                    </button>
                  ) : null}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Lịch nghỉ phép cá nhân theo tháng (lưu toàn bộ lịch sử) */}
      <LeaveCalendarBoard
        requests={filteredRequests}
        mode="personal"
        lang={lang}
      />
    </div>
  );
}
