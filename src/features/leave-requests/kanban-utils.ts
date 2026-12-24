import type { Locale } from "@/lib/i18n";
import type { LeaveRequestWithDetails } from "./types";

function getUtcDayTimestamp(value: Date | string): number {
  const d = typeof value === "string" ? new Date(value) : value;
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

function getLocalTodayUtcTimestamp(): number {
  const now = new Date();
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
}

function getTimeMs(value: Date | string | null | undefined): number {
  if (!value) return 0;
  return typeof value === "string" ? new Date(value).getTime() : value.getTime();
}

function formatShortDayMonth(value: Date | string): string {
  const d = typeof value === "string" ? new Date(value) : value;
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}`;
}

/**
 * Cột Chờ duyệt: xếp theo ngày bắt đầu nghỉ gần nhất lên đầu (VD: 31/12 trước 01/01)
 * để cấp duyệt luôn thấy đơn sắp nghỉ trước.
 */
export function sortPendingByLeaveDate(
  items: LeaveRequestWithDetails[]
): LeaveRequestWithDetails[] {
  return [...items].sort((a, b) => {
    const startDiff =
      getUtcDayTimestamp(a.startDate) - getUtcDayTimestamp(b.startDate);
    if (startDiff !== 0) return startDiff;
    return getTimeMs(a.createdAt) - getTimeMs(b.createdAt);
  });
}

/**
 * Cột Đã duyệt: đẩy nhóm Đang nghỉ / Sắp nghỉ lên trên theo thứ tự gần nhất
 * (VD: 31/12 trước 01/01), còn nhóm Đã nghỉ xong tự trôi xuống dưới.
 */
export function sortApprovedByLeaveDate(
  items: LeaveRequestWithDetails[]
): LeaveRequestWithDetails[] {
  const todayTs = getLocalTodayUtcTimestamp();
  return [...items].sort((a, b) => {
    const aEnd = getUtcDayTimestamp(a.endDate);
    const bEnd = getUtcDayTimestamp(b.endDate);
    const aFinished = aEnd < todayTs;
    const bFinished = bEnd < todayTs;

    if (aFinished !== bFinished) {
      return aFinished ? 1 : -1;
    }

    if (!aFinished) {
      const startDiff =
        getUtcDayTimestamp(a.startDate) - getUtcDayTimestamp(b.startDate);
      if (startDiff !== 0) return startDiff;
      return getTimeMs(b.completedAt ?? b.updatedAt) - getTimeMs(a.completedAt ?? a.updatedAt);
    }

    // Nhóm đã nghỉ xong: ai vừa nghỉ xong gần nhất lên đầu nhóm
    return bEnd - aEnd;
  });
}

/**
 * Cột Từ chối / Đã hủy: mới xử lý gần nhất lên đầu.
 */
export function sortClosedByProcessedDate(
  items: LeaveRequestWithDetails[]
): LeaveRequestWithDetails[] {
  return [...items].sort(
    (a, b) =>
      getTimeMs(b.completedAt ?? b.updatedAt ?? b.createdAt) -
      getTimeMs(a.completedAt ?? a.updatedAt ?? a.createdAt)
  );
}

/**
 * Nhãn trạng thái thời điểm nghỉ cho đơn Đã duyệt (Đang nghỉ / Sắp nghỉ / Đã nghỉ xong).
 */
export function getApprovedLeavePhase(
  req: LeaveRequestWithDetails,
  lang: Locale
): { label: string; className: string } | null {
  if (req.status !== "APPROVED") return null;

  const todayTs = getLocalTodayUtcTimestamp();
  const startTs = getUtcDayTimestamp(req.startDate);
  const endTs = getUtcDayTimestamp(req.endDate);

  if (startTs <= todayTs && endTs >= todayTs) {
    return {
      label: lang === "en" ? "On leave now" : "Đang nghỉ",
      className:
        "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300",
    };
  }
  if (startTs > todayTs) {
    return {
      label: lang === "en" ? "Upcoming" : "Sắp nghỉ",
      className:
        "bg-teal-50 text-brand dark:bg-brand-deep/60 dark:text-teal-300",
    };
  }
  return {
    label: lang === "en" ? "Completed" : "Đã nghỉ xong",
    className:
      "bg-slate-200/75 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
  };
}

/**
 * Chuỗi ngày nộp / ngày duyệt / ngày từ chối / ngày hủy để hiển thị gọn trên thẻ.
 */
export function getCardActionDateLabel(
  req: LeaveRequestWithDetails,
  lang: Locale
): string {
  if (req.status === "PENDING") {
    const d = formatShortDayMonth(req.createdAt);
    return lang === "en" ? `Submitted ${d}` : `Nộp ${d}`;
  }
  const ref = req.completedAt ?? req.updatedAt ?? req.createdAt;
  const d = formatShortDayMonth(ref);
  if (req.status === "APPROVED") {
    return lang === "en" ? `Approved ${d}` : `Duyệt ${d}`;
  }
  if (req.status === "REJECTED") {
    return lang === "en" ? `Rejected ${d}` : `Từ chối ${d}`;
  }
  return lang === "en" ? `Cancelled ${d}` : `Hủy ${d}`;
}
