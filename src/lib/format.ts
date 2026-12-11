const VIETNAM_TIMEZONE = "Asia/Ho_Chi_Minh";

const dateFormatter = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "UTC",
});

const dateTimeFormatter = new Intl.DateTimeFormat("vi-VN", {
  hour: "2-digit",
  minute: "2-digit",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: VIETNAM_TIMEZONE,
});

const vnIsoDateFormatter = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: VIETNAM_TIMEZONE,
});

export function formatDateVi(date: Date | string): string {
  const parsed = typeof date === "string" ? new Date(date) : date;
  return dateFormatter.format(parsed);
}

export function formatDateRangeVi(startDate: Date | string, endDate: Date | string): string {
  const start = formatDateVi(startDate);
  const end = formatDateVi(endDate);
  return start === end ? start : `${start} – ${end}`;
}

export function formatDateTimeVi(date: Date | string): string {
  const parsed = typeof date === "string" ? new Date(date) : date;
  return dateTimeFormatter.format(parsed);
}

/**
 * Luôn trả về ngày hôm nay theo đúng múi giờ Việt Nam (UTC+7 / Asia/Ho_Chi_Minh) ở định dạng YYYY-MM-DD.
 */
export function getTodayIsoDate(): string {
  return vnIsoDateFormatter.format(new Date());
}
