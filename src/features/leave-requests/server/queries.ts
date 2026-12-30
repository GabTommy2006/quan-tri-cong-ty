import {
  ApproverScope,
  ApprovalStepStatus,
  RequestStatus,
} from "@prisma/client";
import { db } from "@/lib/db";
import type { UserWithOrgContext } from "@/features/organization/types";
import { canUserMonitorCompany } from "@/lib/session";
import {
  canUserActOnStep,
  findEligibleApproversForStep,
  resolveOverrideTargetStep,
} from "@/features/workflow/server/resolver";
import {
  computeAnnualLeaveQuota,
  type AnnualLeaveQuotaSummary,
} from "../quota";
import { LEAVE_REQUEST_DETAILS_INCLUDE, type LeaveRequestWithDetails } from "../types";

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
    take: 150,
  });
}

/**
 * Lấy chi tiết một đơn xin nghỉ phép kèm thông tin người có quyền duyệt bước hiện tại (nếu đang PENDING).
 */
export async function getLeaveRequestDetailById(
  requestId: string,
  viewer: UserWithOrgContext
) {
  if (!viewer.isActive) return null;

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

  const isRequester = viewer.id === request.requesterId;
  const isPending = request.status === RequestStatus.PENDING;
  const canViewerApprove = Boolean(
    isPending &&
      currentStep &&
      canUserActOnStep(viewer, currentStep) &&
      (isFinalStep || !isRequester)
  );
  const overrideContext =
    isPending && !canViewerApprove
      ? resolveOverrideTargetStep(viewer, request.requesterId, request.approvalSteps)
      : null;
  const hasProcessedRequest = request.approvalSteps.some(
    (step) => step.actedById === viewer.id &&
      (step.status === ApprovalStepStatus.APPROVED || step.status === ApprovalStepStatus.REJECTED)
  );

  if (
    !isRequester &&
    !canViewerApprove &&
    !overrideContext &&
    !hasProcessedRequest &&
    !canUserMonitorCompany(viewer)
  ) {
    return null;
  }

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

  const canViewerCancel = isRequester && isPending;
  const hasAnyApprovedStep = request.approvalSteps.some(
    (step) => step.status === ApprovalStepStatus.APPROVED
  );
  const canViewerEdit = isRequester && isPending && !hasAnyApprovedStep;
  const canViewerResubmit =
    isRequester &&
    (request.status === RequestStatus.REJECTED ||
      request.status === RequestStatus.CANCELLED);

  return {
    request,
    currentStep,
    currentEligibleApprovers,
    canViewerApprove,
    overrideContext,
    canViewerCancel,
    canViewerEdit,
    canViewerResubmit,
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
    take: 100,
  });
}

/**
 * HỘP THƯ ĐƠN CÓ THỂ DUYỆT VƯỢT QUYỀN:
 * Lọc các đơn đang PENDING đang dừng ở cấp dưới mà quản lý này có bước WAITING ở cấp cao hơn (đúng phòng ban / toàn công ty).
 */
export async function getOverrideableRequestsForUser(
  user: UserWithOrgContext
): Promise<LeaveRequestWithDetails[]> {
  if (!user.isActive) return [];

  const candidates = await db.leaveRequest.findMany({
    where: {
      status: RequestStatus.PENDING,
      approvalSteps: {
        some: {
          status: ApprovalStepStatus.WAITING,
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

  return candidates.filter(
    (req) =>
      resolveOverrideTargetStep(user, req.requesterId, req.approvalSteps) !==
      null
  );
}

/**
 * Lấy danh sách các đợt nghỉ phép đã được phê duyệt của một cá nhân (phục vụ lưu lịch sử trong Hồ sơ cá nhân).
 */
export async function getApprovedLeaveHistoryForUser(requesterId: string) {
  return db.leaveRequest.findMany({
    where: {
      requesterId,
      status: RequestStatus.APPROVED,
    },
    select: {
      id: true,
      leaveType: true,
      startDate: true,
      endDate: true,
      totalDays: true,
    },
    orderBy: {
      startDate: "desc",
    },
    take: 30,
  });
}

/**
 * Tính tổng hợp quỹ ngày phép năm (ANNUAL) của nhân sự trong năm hiện tại.
 */
export async function getAnnualLeaveQuotaSummaryForUser(
  requesterId: string,
  totalQuota: number | null | undefined,
  year = new Date().getFullYear()
): Promise<AnnualLeaveQuotaSummary> {
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const yearEnd = new Date(Date.UTC(year + 1, 0, 1));

  const annualRequests = await db.leaveRequest.findMany({
    where: {
      requesterId,
      leaveType: "ANNUAL",
      status: {
        in: [RequestStatus.APPROVED, RequestStatus.PENDING],
      },
      startDate: {
        gte: yearStart,
        lt: yearEnd,
      },
    },
    select: {
      leaveType: true,
      status: true,
      startDate: true,
      totalDays: true,
    },
  });

  return computeAnnualLeaveQuota({
    totalQuota,
    requests: annualRequests,
    year,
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
    take: 250,
  });
}
