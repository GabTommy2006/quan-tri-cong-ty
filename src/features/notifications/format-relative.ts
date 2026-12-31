import type { Locale } from "@/lib/i18n";

/**
 * Định dạng thời gian tương đối cho danh sách thông báo (song ngữ VI/EN).
 */
export function formatRelativeTime(
  value: Date | string,
  lang: Locale = "vi",
  nowMs: number = Date.now()
): string {
  const date = typeof value === "string" ? new Date(value) : value;
  const ts = date.getTime();
  if (Number.isNaN(ts)) return "";

  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));

  if (diffSec < 60) {
    return lang === "en" ? "Just now" : "Vừa xong";
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return lang === "en" ? `${diffMin}m ago` : `${diffMin} phút trước`;
  }
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) {
    return lang === "en" ? `${diffHour}h ago` : `${diffHour} giờ trước`;
  }
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) {
    return lang === "en" ? `${diffDay}d ago` : `${diffDay} ngày trước`;
  }

  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

/**
 * Định dạng nhãn số thông báo chưa đọc hiển thị trên chuông (tối đa "9+").
 */
export function formatUnreadBadge(count: number): string | null {
  if (!Number.isFinite(count) || count <= 0) return null;
  return count > 9 ? "9+" : String(Math.floor(count));
}
