import type { LeaveType, Prisma, RequestStatus } from "@prisma/client";

export const LEAVE_TYPE_LABELS: Record<LeaveType, string> = {
  ANNUAL: "Nghỉ phép năm",
  SICK: "Nghỉ ốm",
  PERSONAL: "Nghỉ việc riêng",
  UNPAID: "Nghỉ không lương",
};

export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  PENDING: "Đang chờ duyệt",
  APPROVED: "Đã phê duyệt",
  REJECTED: "Từ chối",
  CANCELLED: "Đã hủy",
};

export const LEAVE_REQUEST_DETAILS_INCLUDE = {
  workflow: {
    select: {
      version: true,
      name: true,
    },
  },
  requester: {
    select: {
      employeeCode: true,
      name: true,
      avatarUrl: true,
      role: { select: { code: true, name: true } },
      department: { select: { code: true, name: true } },
    },
  },
  approvalSteps: {
    orderBy: { stepOrder: "asc" },
    include: {
      approverRole: { select: { code: true, name: true, level: true } },
      actedBy: { select: { name: true } },
    },
  },
} as const satisfies Prisma.LeaveRequestInclude;

export type LeaveRequestWithDetails = Prisma.LeaveRequestGetPayload<{
  include: typeof LEAVE_REQUEST_DETAILS_INCLUDE;
}>;
