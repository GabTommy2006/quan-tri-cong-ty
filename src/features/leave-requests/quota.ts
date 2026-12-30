import type { LeaveType, RequestStatus } from "@prisma/client";

export const DEFAULT_ANNUAL_LEAVE_QUOTA = 12;

export interface QuotaLeaveItem {
  leaveType: LeaveType;
  status: RequestStatus;
  startDate: Date | string;
  totalDays: number;
}

export interface AnnualLeaveQuotaSummary {
  year: number;
  totalQuota: number;
  usedDays: number;
  pendingDays: number;
  /** Số ngày còn lại khả dụng (không âm, >= 0) */
  remainingDays: number;
  /** Số ngày đã vượt quá quỹ (0 nếu chưa vượt) */
  exceededDays: number;
}

/**
 * Tính tổng hợp quỹ ngày phép năm (chỉ tính các đơn loại ANNUAL trong năm dương lịch chỉ định).
 * Các loại phép khác (SICK, PERSONAL, UNPAID) hoặc đơn bị REJECTED/CANCELLED không trừ vào quỹ phép năm.
 */
export function computeAnnualLeaveQuota(params: {
  totalQuota?: number | null;
  requests: QuotaLeaveItem[];
  year?: number;
}): AnnualLeaveQuotaSummary {
  const year = params.year ?? new Date().getFullYear();
  const totalQuota =
    typeof params.totalQuota === "number" && Number.isFinite(params.totalQuota) && params.totalQuota >= 0
      ? params.totalQuota
      : DEFAULT_ANNUAL_LEAVE_QUOTA;

  let usedDays = 0;
  let pendingDays = 0;

  for (const req of params.requests) {
    if (req.leaveType !== "ANNUAL") continue;
    if (req.status !== "APPROVED" && req.status !== "PENDING") continue;

    const start =
      typeof req.startDate === "string" ? new Date(req.startDate) : req.startDate;
    if (Number.isNaN(start.getTime())) continue;
    if (start.getUTCFullYear() !== year) continue;

    const days = Number.isFinite(req.totalDays) ? Math.max(0, req.totalDays) : 0;
    if (req.status === "APPROVED") {
      usedDays += days;
    } else {
      pendingDays += days;
    }
  }

  const totalCommitted = usedDays + pendingDays;
  const remainingDays = Math.max(0, totalQuota - totalCommitted);
  const exceededDays = Math.max(0, totalCommitted - totalQuota);

  return {
    year,
    totalQuota,
    usedDays,
    pendingDays,
    remainingDays,
    exceededDays,
  };
}

/**
 * Kiểm tra xem một đơn nghỉ phép năm mới có làm vượt quỹ hay không (chỉ dùng để cảnh báo mềm, KHÔNG chặn cứng).
 */
export function checkAnnualQuotaOverflow(
  summary: AnnualLeaveQuotaSummary,
  additionalDays: number
): {
  exceeds: boolean;
  overflowDays: number;
  projectedTotal: number;
} {
  const safeAdd = Number.isFinite(additionalDays) ? Math.max(0, additionalDays) : 0;
  const projectedTotal = summary.usedDays + summary.pendingDays + safeAdd;
  const overflowDays = Math.max(0, projectedTotal - summary.totalQuota);

  return {
    exceeds: overflowDays > 0,
    overflowDays,
    projectedTotal,
  };
}
