import { formatDateVi } from "@/lib/format";
import {
  getMessages,
  translateDepartmentName,
  translateRoleName,
  type Locale,
} from "@/lib/i18n";
import type { LeaveRequestWithDetails } from "./types";

export type ExportReportMode = "SUMMARY" | "DETAILED";
export type ExportPeriodType = "MONTH" | "YEAR" | "ALL";
export type ExportStatusScope = "APPROVED_ONLY" | "ALL";

export interface ExportFilterOptions {
  periodType: ExportPeriodType;
  year: number;
  /** 1..12 (chỉ dùng khi periodType === "MONTH") */
  month: number;
  departmentCode: string;
  statusScope: ExportStatusScope;
}

const FORMULA_INJECTION_PREFIX = /^[=+\-@\t\r]/;

/**
 * Làm sạch 1 ô CSV chuẩn RFC 4180 + chống CSV Formula Injection (CWE-1236)
 * khi mở bằng Microsoft Excel.
 */
export function sanitizeCsvCell(raw: string | number | null | undefined): string {
  if (raw === null || raw === undefined) return "";
  let text = String(raw).replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  if (FORMULA_INJECTION_PREFIX.test(text)) {
    text = `'${text}`;
  }

  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function toIsoDate(value: Date | string): string {
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

/**
 * Lọc danh sách đơn nghỉ phép theo kỳ báo cáo (tháng / năm / toàn bộ),
 * phòng ban và phạm vi trạng thái.
 */
export function filterRequestsForExport(
  requests: LeaveRequestWithDetails[],
  options: ExportFilterOptions
): LeaveRequestWithDetails[] {
  const monthStartIso =
    options.periodType === "MONTH"
      ? `${options.year}-${String(options.month).padStart(2, "0")}-01`
      : null;
  const monthEndDay =
    options.periodType === "MONTH"
      ? new Date(Date.UTC(options.year, options.month, 0)).getUTCDate()
      : 31;
  const monthEndIso =
    options.periodType === "MONTH"
      ? `${options.year}-${String(options.month).padStart(2, "0")}-${String(monthEndDay).padStart(2, "0")}`
      : null;

  const yearStartIso = `${options.year}-01-01`;
  const yearEndIso = `${options.year}-12-31`;

  return requests.filter((req) => {
    if (
      options.departmentCode !== "ALL" &&
      req.requester.department.code !== options.departmentCode
    ) {
      return false;
    }

    if (options.statusScope === "APPROVED_ONLY" && req.status !== "APPROVED") {
      return false;
    }

    const reqStart = toIsoDate(req.startDate);
    const reqEnd = toIsoDate(req.endDate);
    if (!reqStart || !reqEnd) return false;

    if (options.periodType === "MONTH" && monthStartIso && monthEndIso) {
      return reqEnd >= monthStartIso && reqStart <= monthEndIso;
    }
    if (options.periodType === "YEAR") {
      return reqEnd >= yearStartIso && reqStart <= yearEndIso;
    }

    return true;
  });
}

/**
 * Tạo nội dung CSV (kèm UTF-8 BOM) cho Báo cáo CHI TIẾT từng đơn nghỉ phép.
 */
export function buildDetailedLeaveCsv(
  requests: LeaveRequestWithDetails[],
  lang: Locale = "vi"
): string {
  const t = getMessages(lang);
  const headers =
    lang === "en"
      ? [
          "Employee ID",
          "Full Name",
          "Department",
          "Role",
          "Leave Type",
          "Start Date",
          "End Date",
          "Working Days",
          "Status",
          "Workflow Version",
          "Submitted Date",
          "Processed Date",
          "Reason",
        ]
      : [
          "Mã NV",
          "Họ tên",
          "Phòng ban",
          "Chức vụ",
          "Loại phép",
          "Từ ngày",
          "Đến ngày",
          "Số ngày công",
          "Trạng thái",
          "Quy trình",
          "Ngày nộp",
          "Ngày xử lý",
          "Lý do",
        ];

  const sorted = [...requests].sort((a, b) =>
    toIsoDate(a.startDate).localeCompare(toIsoDate(b.startDate))
  );

  const lines = [headers.map(sanitizeCsvCell).join(",")];

  for (const req of sorted) {
    const processedDate = req.completedAt ?? (req.status !== "PENDING" ? req.updatedAt : null);
    const row = [
      req.requester.employeeCode,
      req.requester.name,
      translateDepartmentName(
        req.requester.department.code,
        req.requester.department.name,
        lang
      ),
      translateRoleName(req.requester.role.code, req.requester.role.name, lang),
      t.leaveTypes[req.leaveType],
      formatDateVi(req.startDate),
      formatDateVi(req.endDate),
      req.totalDays,
      t.requestStatuses[req.status],
      `v${req.workflow.version}`,
      formatDateVi(req.createdAt),
      processedDate ? formatDateVi(processedDate) : "",
      req.reason,
    ];
    lines.push(row.map(sanitizeCsvCell).join(","));
  }

  return `\uFEFF${lines.join("\r\n")}`;
}

export interface EmployeeLeaveSummaryRow {
  employeeCode: string;
  name: string;
  departmentName: string;
  roleName: string;
  annualDays: number;
  sickDays: number;
  personalDays: number;
  unpaidDays: number;
  totalApprovedDays: number;
  pendingCount: number;
}

/**
 * Gom dữ liệu tổng hợp ngày nghỉ theo từng nhân sự (phục vụ chấm công cuối tháng/năm).
 */
export function aggregateLeaveSummaryByEmployee(
  requests: LeaveRequestWithDetails[],
  lang: Locale = "vi"
): EmployeeLeaveSummaryRow[] {
  const map = new Map<string, EmployeeLeaveSummaryRow>();

  for (const req of requests) {
    const key = req.requester.employeeCode || req.requester.name;
    let row = map.get(key);
    if (!row) {
      row = {
        employeeCode: req.requester.employeeCode,
        name: req.requester.name,
        departmentName: translateDepartmentName(
          req.requester.department.code,
          req.requester.department.name,
          lang
        ),
        roleName: translateRoleName(
          req.requester.role.code,
          req.requester.role.name,
          lang
        ),
        annualDays: 0,
        sickDays: 0,
        personalDays: 0,
        unpaidDays: 0,
        totalApprovedDays: 0,
        pendingCount: 0,
      };
      map.set(key, row);
    }

    if (req.status === "APPROVED") {
      row.totalApprovedDays += req.totalDays;
      if (req.leaveType === "ANNUAL") row.annualDays += req.totalDays;
      else if (req.leaveType === "SICK") row.sickDays += req.totalDays;
      else if (req.leaveType === "PERSONAL") row.personalDays += req.totalDays;
      else if (req.leaveType === "UNPAID") row.unpaidDays += req.totalDays;
    } else if (req.status === "PENDING") {
      row.pendingCount += 1;
    }
  }

  return Array.from(map.values()).sort((a, b) =>
    a.employeeCode.localeCompare(b.employeeCode)
  );
}

/**
 * Tạo nội dung CSV (kèm UTF-8 BOM) cho Bảng TỔNG HỢP CHẤM CÔNG theo nhân sự.
 */
export function buildSummaryLeaveCsv(
  requests: LeaveRequestWithDetails[],
  lang: Locale = "vi"
): string {
  const headers =
    lang === "en"
      ? [
          "Employee ID",
          "Full Name",
          "Department",
          "Role",
          "Annual Leave (Approved)",
          "Sick Leave (Approved)",
          "Personal Leave (Approved)",
          "Unpaid Leave (Approved)",
          "Total Approved Days",
          "Pending Requests",
        ]
      : [
          "Mã NV",
          "Họ tên",
          "Phòng ban",
          "Chức vụ",
          "Phép năm (đã duyệt)",
          "Nghỉ ốm (đã duyệt)",
          "Việc riêng (đã duyệt)",
          "Không lương (đã duyệt)",
          "Tổng ngày đã duyệt",
          "Đơn đang chờ",
        ];

  const rows = aggregateLeaveSummaryByEmployee(requests, lang);
  const lines = [headers.map(sanitizeCsvCell).join(",")];

  for (const row of rows) {
    lines.push(
      [
        row.employeeCode,
        row.name,
        row.departmentName,
        row.roleName,
        row.annualDays,
        row.sickDays,
        row.personalDays,
        row.unpaidDays,
        row.totalApprovedDays,
        row.pendingCount,
      ]
        .map(sanitizeCsvCell)
        .join(",")
    );
  }

  return `\uFEFF${lines.join("\r\n")}`;
}

export function buildExportFilename(
  mode: ExportReportMode,
  options: Pick<ExportFilterOptions, "periodType" | "year" | "month">
): string {
  const prefix =
    mode === "SUMMARY"
      ? "kora-tong-hop-nghi-phep"
      : "kora-chi-tiet-nghi-phep";
  if (options.periodType === "MONTH") {
    return `${prefix}-${options.year}-${String(options.month).padStart(2, "0")}.csv`;
  }
  if (options.periodType === "YEAR") {
    return `${prefix}-${options.year}.csv`;
  }
  return `${prefix}-tat-ca.csv`;
}
