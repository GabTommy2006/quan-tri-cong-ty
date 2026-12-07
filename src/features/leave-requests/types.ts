export const LEAVE_TYPE_LABELS = {
  ANNUAL: "Nghỉ phép năm",
  SICK: "Nghỉ ốm",
  PERSONAL: "Nghỉ việc riêng",
  UNPAID: "Nghỉ không lương",
} as const;

export const REQUEST_STATUS_LABELS = {
  PENDING: "Đang chờ duyệt",
  APPROVED: "Đã phê duyệt",
  REJECTED: "Từ chối",
  CANCELLED: "Đã hủy",
} as const;
