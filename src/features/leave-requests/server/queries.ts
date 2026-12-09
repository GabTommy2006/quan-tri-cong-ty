import {
  ApproverScope,
  ApprovalStepStatus,
  RequestStatus,
} from "@prisma/client";
import { db } from "@/lib/db";
import type { UserWithOrgContext } from "@/features/organization/types";
import {
  canUserActOnStep,
  findEligibleApproversForStep,
} from "@/features/workflow/server/resolver";
import type { LeaveRequestWithDetails } from "../types";

const LEAVE_REQUEST_DETAILS_INCLUDE = {
  requester: {
    include: {
      role: true,
      department: true,
    },
  },
  workflow: true,
  approvalSteps: {
    orderBy: {
      stepOrder: "asc" as const,
    },
    include: {
      approverRole: true,
      targetDepartment: true,
      actedBy: {
        include: {
          role: true,
          department: true,
        },
      },
    },
  },
} as const;

/**
 * Lấy danh sách đơn xin nghỉ phép do chính nhân sự này tạo.
 */
export async function getMyLeaveRequests(
  requesterId: string
): Promise<LeaveRequestWithDetails[]> {
  return db.leaveRequest.findMany({
    where: {
      requesterId,
    },
    include: LEAVE_REQUEST_DETAILS_INCLUDE,
    orderBy: {
      createdAt: "desc",
    },
  });
}

/**
 * Lấy chi tiết một đơn xin nghỉ phép kèm thông tin người có quyền duyệt bước hiện tại (nếu đang PENDING).
 */
export async function getLeaveRequestDetailById(
  requestId: string,
  viewer?: UserWithOrgContext | null
) {
  const request = await db.leaveRequest.findUnique({
    where: { id: requestId },
    include: LEAVE_REQUEST_DETAILS_INCLUDE,
  });

  if (!request) {
    return null;
  }

  const currentStep =
    request.approvalSteps.find(
      (step) => step.status === ApprovalStepStatus.CURRENT
    ) ?? null;

  const isFinalStep =
    currentStep !== null &&
    currentStep.stepOrder ===
      request.approvalSteps[request.approvalSteps.length - 1]?.stepOrder;

  const currentEligibleApprovers = currentStep
    ? await findEligibleApproversForStep(
        {
          approverRoleId: currentStep.approverRoleId,
          scope: currentStep.scope,
          targetDepartmentId: currentStep.targetDepartmentId,
        },
        {
          excludeUserId: isFinalStep ? undefined : request.requesterId,
        }
      )
    : [];

  const canViewerApprove = Boolean(
    viewer &&
      request.status === RequestStatus.PENDING &&
      currentStep &&
      canUserActOnStep(viewer, currentStep) &&
      (isFinalStep || viewer.id !== request.requesterId)
  );

  const canViewerCancel = Boolean(
    viewer &&
      request.status === RequestStatus.PENDING &&
      viewer.id === request.requesterId
  );

  return {
    request,
    currentStep,
    currentEligibleApprovers,
    canViewerApprove,
    canViewerCancel,
  };
}

/**
 * HỘP THƯ CHỜ TÔI DUYỆT:
 * Lọc chính xác các đơn đang PENDING có bước CURRENT khớp với Role & Phòng ban của người đang đăng nhập.
 */
export async function getPendingApprovalRequestsForUser(
  user: UserWithOrgContext
): Promise<LeaveRequestWithDetails[]> {
  return db.leaveRequest.findMany({
    where: {
      status: RequestStatus.PENDING,
      approvalSteps: {
        some: {
          status: ApprovalStepStatus.CURRENT,
          approverRoleId: user.roleId,
          OR: [
            { scope: ApproverScope.COMPANY_WIDE },
            {
              scope: ApproverScope.SAME_DEPARTMENT,
              targetDepartmentId: user.departmentId,
            },
          ],
        },
      },
    },
    include: LEAVE_REQUEST_DETAILS_INCLUDE,
    orderBy: {
      createdAt: "asc",
    },
  });
}

/**
 * Đếm nhanh số lượng đơn đang chờ nhân sự này phê duyệt (hiển thị Badge trên thanh điều hướng).
 */
export async function getPendingApprovalCountForUser(
  user: UserWithOrgContext
): Promise<number> {
  return db.leaveRequest.count({
    where: {
      status: RequestStatus.PENDING,
      approvalSteps: {
        some: {
          status: ApprovalStepStatus.CURRENT,
          approverRoleId: user.roleId,
          OR: [
            { scope: ApproverScope.COMPANY_WIDE },
            {
              scope: ApproverScope.SAME_DEPARTMENT,
              targetDepartmentId: user.departmentId,
            },
          ],
        },
      },
    },
  });
}

/**
 * Lịch sử các đơn mà cấp quản lý này đã từng bấm Duyệt hoặc Từ chối.
 */
export async function getProcessedApprovalHistoryForUser(
  actorId: string
): Promise<LeaveRequestWithDetails[]> {
  return db.leaveRequest.findMany({
    where: {
      approvalSteps: {
        some: {
          actedById: actorId,
          status: {
            in: [ApprovalStepStatus.APPROVED, ApprovalStepStatus.REJECTED],
          },
        },
      },
    },
    include: LEAVE_REQUEST_DETAILS_INCLUDE,
    orderBy: {
      updatedAt: "desc",
    },
  });
}

/**
 * Lấy toàn bộ đơn nghỉ phép trên toàn công ty (dành riêng cho trang Giám sát của Ban Giám đốc).
 */
export async function getAllCompanyLeaveRequests(): Promise<
  LeaveRequestWithDetails[]
> {
  return db.leaveRequest.findMany({
    include: LEAVE_REQUEST_DETAILS_INCLUDE,
    orderBy: {
      createdAt: "desc",
    },
  });
}
