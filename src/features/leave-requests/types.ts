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

export type LeaveRequestWithDetails = Prisma.LeaveRequestGetPayload<{
  include: {
    requester: {
      include: {
        role: true;
        department: true;
      };
    };
    workflow: true;
    approvalSteps: {
      include: {
        approverRole: true;
        targetDepartment: true;
        actedBy: {
          include: {
            role: true;
            department: true;
          };
        };
      };
    };
  };
}>;
