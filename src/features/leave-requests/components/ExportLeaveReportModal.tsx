"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Download, FileSpreadsheet, Table2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { translateDepartmentName, type Locale } from "@/lib/i18n";
import { CustomSelect } from "@/components/ui/CustomSelect";
import {
  aggregateLeaveSummaryByEmployee,
  buildDetailedLeaveCsv,
  buildExportFilename,
  buildSummaryLeaveCsv,
  filterRequestsForExport,
  type ExportPeriodType,
  type ExportReportMode,
  type ExportStatusScope,
} from "../export-csv";
import type { LeaveRequestWithDetails } from "../types";

interface ExportLeaveReportModalProps {
  requests: LeaveRequestWithDetails[];
  departments: Array<{ code: string; name: string; count: number }>;
  defaultDeptCode: string;
  lang: Locale;
}

export function ExportLeaveReportModal({
  requests,
  departments,
  defaultDeptCode,
  lang,
}: ExportLeaveReportModalProps) {
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [mode, setMode] = useState<ExportReportMode>("SUMMARY");
  const [periodType, setPeriodType] = useState<ExportPeriodType>("MONTH");
  const [year, setYear] = useState(currentYear);
  const [month, setMonth] = useState(currentMonth);
  const [departmentCode, setDepartmentCode] = useState(defaultDeptCode);
  const [statusScope, setStatusScope] =
    useState<ExportStatusScope>("APPROVED_ONLY");

  function openModal() {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setDepartmentCode(defaultDeptCode);
    setIsClosing(false);
    setIsOpen(true);
  }

  function closeModal() {
    if (isClosing) return;
    setIsClosing(true);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setIsOpen(false);
      setIsClosing(false);
      closeTimerRef.current = null;
    }, 180);
  }

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") closeModal();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, isClosing]);

  const availableYears = useMemo(() => {
    const years = new Set<number>([currentYear, currentYear - 1]);
    for (const req of requests) {
      const d =
        typeof req.startDate === "string"
          ? new Date(req.startDate)
          : req.startDate;
      if (!Number.isNaN(d.getTime())) years.add(d.getUTCFullYear());
    }
    return Array.from(years).sort((a, b) => b - a);
  }, [requests, currentYear]);

  const matchedRequests = useMemo(
    () =>
      filterRequestsForExport(requests, {
        periodType,
        year,
        month,
        departmentCode,
        statusScope,
      }),
    [requests, periodType, year, month, departmentCode, statusScope]
  );

  const matchedEmployeeCount = useMemo(
    () => aggregateLeaveSummaryByEmployee(matchedRequests, lang).length,
    [matchedRequests, lang]
  );

  function handleDownload() {
    if (matchedRequests.length === 0) return;

    const csvContent =
      mode === "SUMMARY"
        ? buildSummaryLeaveCsv(matchedRequests, lang)
        : buildDetailedLeaveCsv(matchedRequests, lang);

    const filename = buildExportFilename(mode, { periodType, year, month });
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    closeModal();
  }

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        className="inline-flex items-center gap-2 rounded-xl bg-surface-ink px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-all duration-150 hover:bg-brand active:scale-[0.97] dark:bg-brand dark:hover:bg-brand-hover"
      >
        <FileSpreadsheet className="h-4 w-4" />
        <span>{lang === "en" ? "Export Excel (.csv)" : "Xuất Excel (.csv)"}</span>
      </button>

      {isOpen && typeof document !== "undefined"
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="export-report-modal-title"
              className={cn(
                "fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm",
                isClosing
                  ? "animate-modal-backdrop-out"
                  : "animate-modal-backdrop-in"
              )}
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) closeModal();
              }}
            >
              <div
                className={cn(
                  "surface-card w-full max-w-xl space-y-5 p-6 sm:p-7",
                  isClosing
                    ? "animate-modal-card-out"
                    : "animate-modal-card-in"
                )}
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-3 border-b border-slate-200/70 pb-4 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-brand dark:bg-brand-deep/60 dark:text-teal-300">
                      <FileSpreadsheet className="h-5 w-5" />
                    </div>
                    <div>
                      <h2
                        id="export-report-modal-title"
                        className="text-lg font-bold text-slate-950 dark:text-white"
                      >
                        {lang === "en"
                          ? "Export Leave Report"
                          : "Xuất báo cáo nghỉ phép (Excel)"}
                      </h2>
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {lang === "en"
                          ? "UTF-8 CSV file ready to open in Microsoft Excel."
                          : "File .csv chuẩn UTF-8 BOM, mở thẳng bằng Excel không lỗi dấu."}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={closeModal}
                    aria-label="Close"
                    className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 active:scale-95 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* 1. Chọn mẫu báo cáo */}
                <div className="space-y-2">
                  <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {lang === "en" ? "Report format" : "Mẫu báo cáo"}
                  </span>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setMode("SUMMARY")}
                      className={cn(
                        "flex items-start gap-3 rounded-xl border-2 p-3.5 text-left transition-all",
                        mode === "SUMMARY"
                          ? "border-brand bg-brand-soft/70 dark:border-teal-500 dark:bg-brand-deep/40"
                          : "border-slate-200/80 bg-white/70 hover:border-slate-300 dark:border-slate-800 dark:bg-surface-darkCanvas"
                      )}
                    >
                      <Table2 className="mt-0.5 h-4 w-4 shrink-0 text-brand dark:text-teal-300" />
                      <div>
                        <p className="text-sm font-bold text-slate-950 dark:text-white">
                          {lang === "en"
                            ? "Payroll summary"
                            : "Tổng hợp chấm công"}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {lang === "en"
                            ? "1 row per employee with totals by leave type"
                            : "Gom theo từng nhân sự & tổng ngày theo loại phép"}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMode("DETAILED")}
                      className={cn(
                        "flex items-start gap-3 rounded-xl border-2 p-3.5 text-left transition-all",
                        mode === "DETAILED"
                          ? "border-brand bg-brand-soft/70 dark:border-teal-500 dark:bg-brand-deep/40"
                          : "border-slate-200/80 bg-white/70 hover:border-slate-300 dark:border-slate-800 dark:bg-surface-darkCanvas"
                      )}
                    >
                      <FileSpreadsheet className="mt-0.5 h-4 w-4 shrink-0 text-brand dark:text-teal-300" />
                      <div>
                        <p className="text-sm font-bold text-slate-950 dark:text-white">
                          {lang === "en"
                            ? "Detailed requests"
                            : "Chi tiết từng đơn"}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {lang === "en"
                            ? "Full list with dates, version, status, and reason"
                            : "Đủ từng đơn, khoảng ngày, quy trình & lý do"}
                        </p>
                      </div>
                    </button>
                  </div>
                </div>

                {/* 2. Kỳ báo cáo */}
                <div className="space-y-3">
                  <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {lang === "en" ? "Reporting period" : "Kỳ báo cáo"}
                  </span>

                  <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200/80 bg-surface-canvas p-1 dark:border-slate-800 dark:bg-surface-darkCanvas">
                    {(
                      [
                        {
                          key: "MONTH",
                          vi: "Theo tháng",
                          en: "By month",
                        },
                        {
                          key: "YEAR",
                          vi: "Cả năm",
                          en: "Full year",
                        },
                        {
                          key: "ALL",
                          vi: "Tất cả",
                          en: "All time",
                        },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setPeriodType(opt.key)}
                        className={cn(
                          "rounded-lg py-1.5 text-xs font-bold transition-colors",
                          periodType === opt.key
                            ? "bg-brand text-white shadow-sm"
                            : "text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
                        )}
                      >
                        {lang === "en" ? opt.en : opt.vi}
                      </button>
                    ))}
                  </div>

                  {periodType !== "ALL" ? (
                    <div
                      className={cn(
                        "grid gap-3",
                        periodType === "MONTH" ? "sm:grid-cols-2" : "grid-cols-1"
                      )}
                    >
                      {periodType === "MONTH" ? (
                        <div className="space-y-1">
                          <span className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                            {lang === "en" ? "Month" : "Tháng"}
                          </span>
                          <CustomSelect
                            value={String(month)}
                            ariaLabel="Month"
                            onChange={(v) => setMonth(Number(v))}
                            options={Array.from({ length: 12 }, (_, idx) => ({
                              value: String(idx + 1),
                              label:
                                lang === "en"
                                  ? `Month ${idx + 1}`
                                  : `Tháng ${idx + 1}`,
                            }))}
                          />
                        </div>
                      ) : null}

                      <div className="space-y-1">
                        <span className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                          {lang === "en" ? "Year" : "Năm"}
                        </span>
                        <CustomSelect
                          value={String(year)}
                          ariaLabel="Year"
                          onChange={(v) => setYear(Number(v))}
                          options={availableYears.map((y) => ({
                            value: String(y),
                            label: String(y),
                          }))}
                        />
                      </div>
                    </div>
                  ) : null}
                </div>

                {/* 3. Phòng ban & Trạng thái */}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <span className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                      {lang === "en" ? "Department" : "Phòng ban"}
                    </span>
                    <CustomSelect
                      value={departmentCode}
                      ariaLabel="Department"
                      onChange={setDepartmentCode}
                      options={[
                        {
                          value: "ALL",
                          label:
                            lang === "en"
                              ? "All departments"
                              : "Tất cả phòng ban",
                        },
                        ...departments.map((d) => ({
                          value: d.code,
                          label: translateDepartmentName(d.code, d.name, lang),
                          badge: d.code,
                        })),
                      ]}
                    />
                  </div>

                  <div className="space-y-1">
                    <span className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                      {lang === "en" ? "Request status" : "Trạng thái đơn"}
                    </span>
                    <CustomSelect
                      value={statusScope}
                      ariaLabel="Status"
                      onChange={(v) => setStatusScope(v as ExportStatusScope)}
                      options={[
                        {
                          value: "APPROVED_ONLY",
                          label:
                            lang === "en"
                              ? "Approved only (Payroll)"
                              : "Chỉ đơn đã duyệt (Chấm công)",
                        },
                        {
                          value: "ALL",
                          label:
                            lang === "en"
                              ? "All statuses"
                              : "Tất cả trạng thái",
                        },
                      ]}
                    />
                  </div>
                </div>

                {/* Xem trước số lượng bản ghi */}
                <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-surface-canvas/80 px-4 py-3 text-xs dark:border-slate-800 dark:bg-surface-darkCanvas">
                  <span className="font-medium text-slate-600 dark:text-slate-300">
                    {lang === "en"
                      ? "Matching records to export:"
                      : "Dữ liệu khớp điều kiện xuất:"}
                  </span>
                  <span className="tabular-nums font-bold text-brand dark:text-teal-300">
                    {matchedRequests.length}{" "}
                    {lang === "en" ? "request(s)" : "đơn"} ·{" "}
                    {matchedEmployeeCount}{" "}
                    {lang === "en" ? "employee(s)" : "nhân sự"}
                  </span>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-end gap-2.5 border-t border-slate-200/70 pt-4 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    {lang === "en" ? "Cancel" : "Đóng"}
                  </button>
                  <button
                    type="button"
                    disabled={matchedRequests.length === 0}
                    onClick={handleDownload}
                    className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:bg-brand-hover active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Download className="h-4 w-4" />
                    <span>
                      {lang === "en"
                        ? "Download Excel (.csv)"
                        : "Tải file Excel (.csv)"}
                    </span>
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
