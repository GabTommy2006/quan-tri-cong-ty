import {
  ApprovalStepStatus,
  LeaveType,
  Prisma,
  RequestStatus,
} from "@prisma/client";
import { db } from "@/lib/db";
import { formatDateRangeVi } from "@/lib/format";
import { WORKFLOW_CODES, WorkflowError } from "../types";
import { getActiveWorkflowByCode } from "./queries";
import {
  buildInitialStepSnapshots,
  canUserActOnStep,
  findEligibleApproversForStep,
  resolveOverrideTargetStep,
} from "./resolver";

export interface SubmitLeaveRequestInput {
  requesterId: string;
  leaveType: LeaveType;
  startDate: Date;
  endDate: Date;
  totalDays: number;
  reason: string;
}

export interface ApproveStepInput {
  requestId: string;
  actorId: string;
  comment?: string;
}

export interface RejectStepInput {
  requestId: string;
  actorId: string;
  reason: string;
}

export interface CancelRequestInput {
  requestId: string;
  actorId: string;
}

export interface UpdatePendingRequestInput {
  requestId: string;
  actorId: string;
  leaveType: LeaveType;
  startDate: Date;
  endDate: Date;
  totalDays: number;
  reason: string;
}

export interface OverrideDecisionInput {
  requestId: string;
  actorId: string;
  reason: string;
}

async function lockLeaveRequest(tx: Prisma.TransactionClient, requestId: string) {
  // Luôn khóa đơn trước khi cập nhật các bước để duyệt, từ chối và hủy dùng cùng thứ tự khóa.
  await tx.$queryRaw`SELECT id FROM "LeaveRequest" WHERE id = ${requestId} FOR NO KEY UPDATE`;
}

/**
 * 1. NỘP ĐƠN MỚI:
 * Tạo bản ghi LeaveRequest + Snapshot toàn bộ các bước từ Workflow hiện hành vào RequestApprovalStep,
 * đồng thời kích hoạt bước hợp lệ đầu tiên sang trạng thái CURRENT.
 */
export async function submitLeaveRequestWorkflow(input: SubmitLeaveRequestInput) {
  return db.$transaction(async (tx) => {
    // Tuần tự hóa các lượt nộp của cùng một người, đồng thời cho phép khóa ngoại tham chiếu đến người đó.
    await tx.$queryRaw`
      SELECT id FROM "User" WHERE id = ${input.requesterId} FOR NO KEY UPDATE
    `;

    const requester = await tx.user.findFirst({
      where: {
        id: input.requesterId,
        isActive: true,
      },
      include: {
        role: true,
        department: true,
      },
    });

    if (!requester) {
      throw new WorkflowError(
        "Không tìm thấy thông tin người nộp đơn hoặc tài khoản đã bị vô hiệu hóa.",
        "FORBIDDEN"
      );
    }

    // Chặn nộp đơn trùng khoảng thời gian với đơn đang chờ duyệt hoặc đã được duyệt
    const overlappingRequest = await tx.leaveRequest.findFirst({
      where: {
        requesterId: requester.id,
        status: {
          in: [RequestStatus.PENDING, RequestStatus.APPROVED],
        },
        startDate: {
          lte: input.endDate,
        },
        endDate: {
          gte: input.startDate,
        },
      },
      orderBy: {
        startDate: "asc",
      },
    });

    if (overlappingRequest) {
      const rangeLabel = formatDateRangeVi(overlappingRequest.startDate, overlappingRequest.endDate);

      throw new WorkflowError(
        `Thời gian xin nghỉ bị trùng với một đơn khác của bạn (${rangeLabel}).`,
        "VALIDATION_ERROR"
      );
    }

    const activeWorkflow = await getActiveWorkflowByCode(
      WORKFLOW_CODES.LEAVE_REQUEST,
      tx
    );

    if (!activeWorkflow || activeWorkflow.steps.length === 0) {
      throw new WorkflowError(
        "Hệ thống chưa cấu hình quy trình phê duyệt nghỉ phép đang hoạt động.",
        "WORKFLOW_NOT_FOUND"
      );
    }

    const { snapshots, firstActiveStepOrder } = await buildInitialStepSnapshots(
      tx,
      requester,
      activeWorkflow.steps
    );

    const createdRequest = await tx.leaveRequest.create({
      data: {
        requesterId: requester.id,
        workflowId: activeWorkflow.id,
        leaveType: input.leaveType,
        startDate: input.startDate,
        endDate: input.endDate,
        totalDays: input.totalDays,
        reason: input.reason.trim(),
        status: RequestStatus.PENDING,
        currentStepOrder: firstActiveStepOrder,
        approvalSteps: {
          create: snapshots,
        },
      },
      include: {
        requester: {
          include: {
            role: true,
            department: true,
          },
        },
        approvalSteps: {
          orderBy: {
            stepOrder: "asc",
          },
          include: {
            approverRole: true,
            targetDepartment: true,
            actedBy: true,
          },
        },
      },
    });

    return createdRequest;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
}

/**
 * 2. PHÊ DUYỆT BƯỚC HIỆN TẠI:
 * - Xác thực actor đúng Role & Phạm vi phòng ban của bước CURRENT.
 * - Đánh dấu bước hiện tại = APPROVED.
 * - Nếu còn bước kế tiếp -> mở khóa bước kế tiếp sang CURRENT.
 * - Nếu đã là bước cuối cùng (Giám đốc duyệt) -> chốt đơn chính thức APPROVED.
 */
export async function approveRequestStep(input: ApproveStepInput) {
  return db.$transaction(async (tx) => {
    const actor = await tx.user.findFirst({
      where: {
        id: input.actorId,
        isActive: true,
      },
      include: {
        role: true,
        department: true,
      },
    });

    if (!actor) {
      throw new WorkflowError(
        "Tài khoản phê duyệt không hợp lệ hoặc đã ngừng hoạt động.",
        "FORBIDDEN"
      );
    }

    await lockLeaveRequest(tx, input.requestId);
    const leaveRequest = await tx.leaveRequest.findUnique({
      where: { id: input.requestId },
      include: {
        approvalSteps: {
          orderBy: { stepOrder: "asc" },
          include: {
            approverRole: true,
          },
        },
      },
    });

    if (!leaveRequest) {
      throw new WorkflowError("Không tìm thấy đơn xin nghỉ phép.", "REQUEST_NOT_FOUND");
    }

    if (leaveRequest.status !== RequestStatus.PENDING) {
      throw new WorkflowError(
        "Đơn này đã kết thúc xử lý, không thể phê duyệt thêm.",
        "INVALID_STATE"
      );
    }

    const currentStepIndex = leaveRequest.approvalSteps.findIndex(
      (step) => step.status === ApprovalStepStatus.CURRENT
    );

    if (currentStepIndex === -1) {
      throw new WorkflowError(
        "Không tìm thấy bước đang chờ phê duyệt hợp lệ trên đơn này.",
        "INVALID_STATE"
      );
    }

    const currentStep = leaveRequest.approvalSteps[currentStepIndex];
    const isFinalStep = currentStepIndex === leaveRequest.approvalSteps.length - 1;

    if (!canUserActOnStep(actor, currentStep)) {
      throw new WorkflowError(
        `Bạn (${actor.role.name} - ${actor.department.name}) không có thẩm quyền phê duyệt bước "${currentStep.stepName}".`,
        "FORBIDDEN"
      );
    }

    if (!isFinalStep && actor.id === leaveRequest.requesterId) {
      throw new WorkflowError(
        "Người nộp đơn không thể tự phê duyệt bước trung gian của chính mình.",
        "FORBIDDEN"
      );
    }

    const now = new Date();

    // Khóa cập nhật nguyên tử (Optimistic Lock): chỉ thành công nếu bước vẫn đang là CURRENT
    // Chống xung đột khi 2 người cùng chức vụ (VD: PGĐ001 & PGĐ002) bấm duyệt cùng 1 thời điểm
    const stepLockResult = await tx.requestApprovalStep.updateMany({
      where: {
        id: currentStep.id,
        status: ApprovalStepStatus.CURRENT,
      },
      data: {
        status: ApprovalStepStatus.APPROVED,
        actedById: actor.id,
        comment: input.comment?.trim() ? input.comment.trim() : null,
        actedAt: now,
      },
    });

    if (stepLockResult.count === 0) {
      throw new WorkflowError(
        "Bước phê duyệt này vừa được một quản lý khác xử lý trước đó. Vui lòng tải lại trang.",
        "INVALID_STATE"
      );
    }

    // Tìm bước WAITING tiếp theo có nhân sự phụ trách
    const remainingSteps = leaveRequest.approvalSteps.slice(currentStepIndex + 1);
    let nextActivatedStep: (typeof remainingSteps)[number] | null = null;

    for (let i = 0; i < remainingSteps.length; i++) {
      const candidate = remainingSteps[i];
      const isCandidateFinal = i === remainingSteps.length - 1;

      if (candidate.status !== ApprovalStepStatus.WAITING) {
        continue;
      }

      const eligibleApprovers = await findEligibleApproversForStep(
        {
          approverRoleId: candidate.approverRoleId,
          scope: candidate.scope,
          targetDepartmentId: candidate.targetDepartmentId,
        },
        {
          client: tx,
          excludeUserId: isCandidateFinal ? undefined : leaveRequest.requesterId,
        }
      );

      if (eligibleApprovers.length === 0) {
        if (!isCandidateFinal) {
          await tx.requestApprovalStep.update({
            where: { id: candidate.id },
            data: {
              status: ApprovalStepStatus.SKIPPED,
              comment: `Tự động bỏ qua do hiện không có nhân sự giữ chức vụ ${candidate.approverRole.name} phù hợp`,
              actedAt: now,
            },
          });
          continue;
        }

        throw new WorkflowError(
          `Không tìm thấy nhân sự giữ chức vụ ${candidate.approverRole.name} cho bước phê duyệt cuối cùng.`,
          "NO_APPROVER_AVAILABLE"
        );
      }

      await tx.requestApprovalStep.update({
        where: { id: candidate.id },
        data: {
          status: ApprovalStepStatus.CURRENT,
        },
      });

      nextActivatedStep = candidate;
      break;
    }

    // Nếu còn bước tiếp theo -> cập nhật currentStepOrder; nếu hết -> chốt đơn APPROVED
    const isFullyApproved = nextActivatedStep === null;

    const updatedRequest = await tx.leaveRequest.update({
      where: { id: leaveRequest.id },
      data: isFullyApproved
        ? {
            status: RequestStatus.APPROVED,
            currentStepOrder: null,
            completedAt: now,
          }
        : {
            currentStepOrder: nextActivatedStep!.stepOrder,
          },
      include: {
        requester: {
          include: {
            role: true,
            department: true,
          },
        },
        approvalSteps: {
          orderBy: { stepOrder: "asc" },
          include: {
            approverRole: true,
            targetDepartment: true,
            actedBy: true,
          },
        },
      },
    });

    return {
      request: updatedRequest,
      approvedStepName: currentStep.stepName,
      isFullyApproved,
      nextStepName: nextActivatedStep?.stepName ?? null,
    };
  });
}

/**
 * 3. TỪ CHỐI ĐƠN Ở BƯỚC HIỆN TẠI:
 * - Bắt buộc kèm lý do từ chối.
 * - Đánh dấu bước hiện tại = REJECTED và dừng toàn bộ luồng đơn (LeaveRequest.status = REJECTED).
 */
export async function rejectRequestStep(input: RejectStepInput) {
  const trimmedReason = input.reason.trim();
  if (!trimmedReason) {
    throw new WorkflowError(
      "Vui lòng nhập lý do từ chối để nhân viên nắm rõ nguyên nhân.",
      "VALIDATION_ERROR"
    );
  }

  return db.$transaction(async (tx) => {
    const actor = await tx.user.findFirst({
      where: {
        id: input.actorId,
        isActive: true,
      },
      include: {
        role: true,
        department: true,
      },
    });

    if (!actor) {
      throw new WorkflowError(
        "Tài khoản phê duyệt không hợp lệ hoặc đã ngừng hoạt động.",
        "FORBIDDEN"
      );
    }

    await lockLeaveRequest(tx, input.requestId);
    const leaveRequest = await tx.leaveRequest.findUnique({
      where: { id: input.requestId },
      include: {
        approvalSteps: {
          orderBy: { stepOrder: "asc" },
        },
      },
    });

    if (!leaveRequest) {
      throw new WorkflowError("Không tìm thấy đơn xin nghỉ phép.", "REQUEST_NOT_FOUND");
    }

    if (leaveRequest.status !== RequestStatus.PENDING) {
      throw new WorkflowError(
        "Đơn này đã kết thúc xử lý, không thể từ chối.",
        "INVALID_STATE"
      );
    }

    const currentStep = leaveRequest.approvalSteps.find(
      (step) => step.status === ApprovalStepStatus.CURRENT
    );

    if (!currentStep) {
      throw new WorkflowError(
        "Không tìm thấy bước đang chờ phê duyệt hợp lệ trên đơn này.",
        "INVALID_STATE"
      );
    }

    if (!canUserActOnStep(actor, currentStep)) {
      throw new WorkflowError(
        `Bạn (${actor.role.name} - ${actor.department.name}) không có thẩm quyền từ chối ở bước "${currentStep.stepName}".`,
        "FORBIDDEN"
      );
    }

    const now = new Date();

    // Khóa cập nhật nguyên tử (Optimistic Lock): chống xung đột khi 2 quản lý xử lý cùng lúc
    const rejectLockResult = await tx.requestApprovalStep.updateMany({
      where: {
        id: currentStep.id,
        status: ApprovalStepStatus.CURRENT,
      },
      data: {
        status: ApprovalStepStatus.REJECTED,
        actedById: actor.id,
        comment: trimmedReason,
        actedAt: now,
      },
    });

    if (rejectLockResult.count === 0) {
      throw new WorkflowError(
        "Bước phê duyệt này vừa được một quản lý khác xử lý trước đó. Vui lòng tải lại trang.",
        "INVALID_STATE"
      );
    }

    const updatedRequest = await tx.leaveRequest.update({
      where: { id: leaveRequest.id },
      data: {
        status: RequestStatus.REJECTED,
        currentStepOrder: null,
        completedAt: now,
      },
      include: {
        requester: {
          include: {
            role: true,
            department: true,
          },
        },
        approvalSteps: {
          orderBy: { stepOrder: "asc" },
          include: {
            approverRole: true,
            targetDepartment: true,
            actedBy: true,
          },
        },
      },
    });

    return {
      request: updatedRequest,
      rejectedStepName: currentStep.stepName,
    };
  });
}

/**
 * 4. NGƯỜI NỘP TỰ HỦY ĐƠN (Khi đơn vẫn đang PENDING):
 */
export async function cancelLeaveRequest(input: CancelRequestInput) {
  return db.$transaction(async (tx) => {
    await lockLeaveRequest(tx, input.requestId);
    const leaveRequest = await tx.leaveRequest.findUnique({
      where: { id: input.requestId },
      include: {
        approvalSteps: true,
      },
    });

    if (!leaveRequest) {
      throw new WorkflowError("Không tìm thấy đơn xin nghỉ phép.", "REQUEST_NOT_FOUND");
    }

    if (leaveRequest.requesterId !== input.actorId) {
      throw new WorkflowError(
        "Chỉ người tạo đơn mới có quyền hủy đơn xin nghỉ phép này.",
        "FORBIDDEN"
      );
    }

    if (leaveRequest.status !== RequestStatus.PENDING) {
      throw new WorkflowError(
        "Chỉ có thể hủy đơn khi đơn vẫn đang trong quá trình chờ duyệt.",
        "INVALID_STATE"
      );
    }

    const now = new Date();

    // Khóa cập nhật nguyên tử: chống xung đột nếu đơn vừa được duyệt xong cùng thời điểm hủy
    const cancelLockResult = await tx.leaveRequest.updateMany({
      where: {
        id: leaveRequest.id,
        status: RequestStatus.PENDING,
      },
      data: {
        status: RequestStatus.CANCELLED,
        currentStepOrder: null,
        completedAt: now,
      },
    });

    if (cancelLockResult.count === 0) {
      throw new WorkflowError(
        "Đơn này vừa thay đổi trạng thái, không thể hủy được nữa.",
        "INVALID_STATE"
      );
    }

    // Đưa bước đang CURRENT về WAITING để đơn rút khỏi hộp thư chờ duyệt của cấp quản lý
    await tx.requestApprovalStep.updateMany({
      where: {
        leaveRequestId: leaveRequest.id,
        status: ApprovalStepStatus.CURRENT,
      },
      data: {
        status: ApprovalStepStatus.WAITING,
      },
    });

    return tx.leaveRequest.findUniqueOrThrow({
      where: { id: leaveRequest.id },
    });
  });
}

/**
 * 4b. NGƯỜI NỘP CHỈNH SỬA ĐƠN ĐANG CHỜ DUYỆT (CHỈ KHI CHƯA CÓ CẤP NÀO DUYỆT):
 * - Chạy trong Transaction + khóa đơn (`FOR NO KEY UPDATE`) chống xung đột với cấp quản lý đang bấm duyệt.
 * - Kiểm tra trùng khoảng ngày với các đơn khác của cùng người nộp.
 */
export async function updatePendingLeaveRequest(
  input: UpdatePendingRequestInput
) {
  return db.$transaction(async (tx) => {
    await lockLeaveRequest(tx, input.requestId);
    const leaveRequest = await tx.leaveRequest.findUnique({
      where: { id: input.requestId },
      include: {
        approvalSteps: {
          select: { status: true },
        },
      },
    });

    if (!leaveRequest) {
      throw new WorkflowError(
        "Không tìm thấy đơn xin nghỉ phép.",
        "REQUEST_NOT_FOUND"
      );
    }

    if (leaveRequest.requesterId !== input.actorId) {
      throw new WorkflowError(
        "Chỉ người tạo đơn mới có quyền chỉnh sửa đơn này.",
        "FORBIDDEN"
      );
    }

    if (leaveRequest.status !== RequestStatus.PENDING) {
      throw new WorkflowError(
        "Chỉ có thể chỉnh sửa khi đơn đang ở trạng thái chờ duyệt.",
        "INVALID_STATE"
      );
    }

    const hasAnyApprovedStep = leaveRequest.approvalSteps.some(
      (step) => step.status === ApprovalStepStatus.APPROVED
    );
    if (hasAnyApprovedStep) {
      throw new WorkflowError(
        "Đơn đã có cấp quản lý phê duyệt nên không thể sửa trực tiếp. Vui lòng hủy đơn và nộp lại đơn mới.",
        "INVALID_STATE"
      );
    }

    const overlappingRequest = await tx.leaveRequest.findFirst({
      where: {
        id: { not: leaveRequest.id },
        requesterId: leaveRequest.requesterId,
        status: {
          in: [RequestStatus.PENDING, RequestStatus.APPROVED],
        },
        startDate: { lte: input.endDate },
        endDate: { gte: input.startDate },
      },
      orderBy: { startDate: "asc" },
    });

    if (overlappingRequest) {
      const rangeLabel = formatDateRangeVi(
        overlappingRequest.startDate,
        overlappingRequest.endDate
      );
      throw new WorkflowError(
        `Thời gian xin nghỉ bị trùng với một đơn khác của bạn (${rangeLabel}).`,
        "VALIDATION_ERROR"
      );
    }

    return tx.leaveRequest.update({
      where: { id: leaveRequest.id },
      data: {
        leaveType: input.leaveType,
        startDate: input.startDate,
        endDate: input.endDate,
        totalDays: input.totalDays,
        reason: input.reason.trim(),
      },
    });
  });
}

/**
 * 5. CẤP TRÊN PHÊ DUYỆT VƯỢT QUYỀN (OVERRIDE APPROVE):
 * - Bỏ qua (SKIPPED) các bước cấp dưới từ CURRENT đến trước bước của actor kèm ghi chú kiểm toán.
 * - Đánh dấu bước của actor = APPROVED (nhãn [Duyệt vượt quyền]).
 * - Nếu còn bước cao hơn phía sau -> chuyển sang CURRENT; nếu là bước chốt cuối -> chốt đơn APPROVED.
 */
export async function overrideApproveRequestStep(input: OverrideDecisionInput) {
  const trimmedReason = input.reason.trim();
  if (trimmedReason.length < 3) {
    throw new WorkflowError(
      "Vui lòng nhập lý do duyệt vượt quyền tối thiểu 3 ký tự.",
      "VALIDATION_ERROR"
    );
  }

  return db.$transaction(async (tx) => {
    const actor = await tx.user.findFirst({
      where: {
        id: input.actorId,
        isActive: true,
      },
      include: {
        role: true,
        department: true,
      },
    });

    if (!actor) {
      throw new WorkflowError(
        "Tài khoản phê duyệt không hợp lệ hoặc đã ngừng hoạt động.",
        "FORBIDDEN"
      );
    }

    await lockLeaveRequest(tx, input.requestId);
    const leaveRequest = await tx.leaveRequest.findUnique({
      where: { id: input.requestId },
      include: {
        approvalSteps: {
          orderBy: { stepOrder: "asc" },
          include: {
            approverRole: true,
          },
        },
      },
    });

    if (!leaveRequest) {
      throw new WorkflowError("Không tìm thấy đơn xin nghỉ phép.", "REQUEST_NOT_FOUND");
    }

    if (leaveRequest.status !== RequestStatus.PENDING) {
      throw new WorkflowError(
        "Đơn này đã kết thúc xử lý, không thể duyệt vượt quyền.",
        "INVALID_STATE"
      );
    }

    const overrideCtx = resolveOverrideTargetStep(
      actor,
      leaveRequest.requesterId,
      leaveRequest.approvalSteps
    );

    if (!overrideCtx) {
      throw new WorkflowError(
        "Bạn không có thẩm quyền duyệt vượt quyền cho đơn này.",
        "FORBIDDEN"
      );
    }

    const { currentStep, targetStep, targetStepIndex, skippedSteps } = overrideCtx;
    const now = new Date();
    const skipAuditComment = `Bỏ qua do ${actor.name} (${actor.role.name}) duyệt vượt quyền: ${trimmedReason}`;

    // Khóa cập nhật nguyên tử trên bước CURRENT để chống xung đột đồng thời
    const currentLock = await tx.requestApprovalStep.updateMany({
      where: {
        id: currentStep.id,
        status: ApprovalStepStatus.CURRENT,
      },
      data: {
        status: ApprovalStepStatus.SKIPPED,
        comment: skipAuditComment,
        actedAt: now,
      },
    });

    if (currentLock.count === 0) {
      throw new WorkflowError(
        "Bước phê duyệt hiện tại vừa được xử lý trước đó. Vui lòng tải lại trang.",
        "INVALID_STATE"
      );
    }

    // Đánh dấu các bước trung gian WAITING bị vượt qua sang SKIPPED
    const intermediateSkippedIds = skippedSteps
      .filter((s) => s.id !== currentStep.id)
      .map((s) => s.id);

    if (intermediateSkippedIds.length > 0) {
      await tx.requestApprovalStep.updateMany({
        where: {
          id: { in: intermediateSkippedIds },
          status: ApprovalStepStatus.WAITING,
        },
        data: {
          status: ApprovalStepStatus.SKIPPED,
          comment: skipAuditComment,
          actedAt: now,
        },
      });
    }

    // Chốt APPROVED cho bước của actor
    await tx.requestApprovalStep.update({
      where: { id: targetStep.id },
      data: {
        status: ApprovalStepStatus.APPROVED,
        actedById: actor.id,
        comment: `[Duyệt vượt quyền] ${trimmedReason}`,
        actedAt: now,
      },
    });

    // Tìm bước WAITING tiếp theo sau bước của actor (nếu còn)
    const remainingSteps = leaveRequest.approvalSteps.slice(targetStepIndex + 1);
    let nextActivatedStep: (typeof remainingSteps)[number] | null = null;

    for (let i = 0; i < remainingSteps.length; i++) {
      const candidate = remainingSteps[i];
      const isCandidateFinal = i === remainingSteps.length - 1;

      if (candidate.status !== ApprovalStepStatus.WAITING) {
        continue;
      }

      const eligibleApprovers = await findEligibleApproversForStep(
        {
          approverRoleId: candidate.approverRoleId,
          scope: candidate.scope,
          targetDepartmentId: candidate.targetDepartmentId,
        },
        {
          client: tx,
          excludeUserId: isCandidateFinal ? undefined : leaveRequest.requesterId,
        }
      );

      if (eligibleApprovers.length === 0) {
        if (!isCandidateFinal) {
          await tx.requestApprovalStep.update({
            where: { id: candidate.id },
            data: {
              status: ApprovalStepStatus.SKIPPED,
              comment: `Tự động bỏ qua do hiện không có nhân sự giữ chức vụ ${candidate.approverRole.name} phù hợp`,
              actedAt: now,
            },
          });
          continue;
        }

        throw new WorkflowError(
          `Không tìm thấy nhân sự giữ chức vụ ${candidate.approverRole.name} cho bước phê duyệt cuối cùng.`,
          "NO_APPROVER_AVAILABLE"
        );
      }

      await tx.requestApprovalStep.update({
        where: { id: candidate.id },
        data: {
          status: ApprovalStepStatus.CURRENT,
        },
      });

      nextActivatedStep = candidate;
      break;
    }

    const isFullyApproved = nextActivatedStep === null;

    const updatedRequest = await tx.leaveRequest.update({
      where: { id: leaveRequest.id },
      data: isFullyApproved
        ? {
            status: RequestStatus.APPROVED,
            currentStepOrder: null,
            completedAt: now,
          }
        : {
            currentStepOrder: nextActivatedStep!.stepOrder,
          },
      include: {
        requester: {
          include: {
            role: true,
            department: true,
          },
        },
        approvalSteps: {
          orderBy: { stepOrder: "asc" },
          include: {
            approverRole: true,
            targetDepartment: true,
            actedBy: true,
          },
        },
      },
    });

    return {
      request: updatedRequest,
      approvedStepName: targetStep.stepName,
      skippedCount: skippedSteps.length,
      isFullyApproved,
      nextStepName: nextActivatedStep?.stepName ?? null,
    };
  });
}

/**
 * 6. CẤP TRÊN TỪ CHỐI VƯỢT QUYỀN (OVERRIDE REJECT):
 * - Bỏ qua (SKIPPED) các bước cấp dưới kèm ghi chú kiểm toán.
 * - Đánh dấu bước của actor = REJECTED và dừng toàn bộ luồng đơn ngay lập tức.
 */
export async function overrideRejectRequestStep(input: OverrideDecisionInput) {
  const trimmedReason = input.reason.trim();
  if (trimmedReason.length < 3) {
    throw new WorkflowError(
      "Vui lòng nhập lý do từ chối vượt quyền tối thiểu 3 ký tự.",
      "VALIDATION_ERROR"
    );
  }

  return db.$transaction(async (tx) => {
    const actor = await tx.user.findFirst({
      where: {
        id: input.actorId,
        isActive: true,
      },
      include: {
        role: true,
        department: true,
      },
    });

    if (!actor) {
      throw new WorkflowError(
        "Tài khoản phê duyệt không hợp lệ hoặc đã ngừng hoạt động.",
        "FORBIDDEN"
      );
    }

    await lockLeaveRequest(tx, input.requestId);
    const leaveRequest = await tx.leaveRequest.findUnique({
      where: { id: input.requestId },
      include: {
        approvalSteps: {
          orderBy: { stepOrder: "asc" },
          include: {
            approverRole: true,
          },
        },
      },
    });

    if (!leaveRequest) {
      throw new WorkflowError("Không tìm thấy đơn xin nghỉ phép.", "REQUEST_NOT_FOUND");
    }

    if (leaveRequest.status !== RequestStatus.PENDING) {
      throw new WorkflowError(
        "Đơn này đã kết thúc xử lý, không thể từ chối vượt quyền.",
        "INVALID_STATE"
      );
    }

    const overrideCtx = resolveOverrideTargetStep(
      actor,
      leaveRequest.requesterId,
      leaveRequest.approvalSteps
    );

    if (!overrideCtx) {
      throw new WorkflowError(
        "Bạn không có thẩm quyền từ chối vượt quyền cho đơn này.",
        "FORBIDDEN"
      );
    }

    const { currentStep, targetStep, skippedSteps } = overrideCtx;
    const now = new Date();
    const skipAuditComment = `Bỏ qua do ${actor.name} (${actor.role.name}) từ chối vượt quyền: ${trimmedReason}`;

    const currentLock = await tx.requestApprovalStep.updateMany({
      where: {
        id: currentStep.id,
        status: ApprovalStepStatus.CURRENT,
      },
      data: {
        status: ApprovalStepStatus.SKIPPED,
        comment: skipAuditComment,
        actedAt: now,
      },
    });

    if (currentLock.count === 0) {
      throw new WorkflowError(
        "Bước phê duyệt hiện tại vừa được xử lý trước đó. Vui lòng tải lại trang.",
        "INVALID_STATE"
      );
    }

    const intermediateSkippedIds = skippedSteps
      .filter((s) => s.id !== currentStep.id)
      .map((s) => s.id);

    if (intermediateSkippedIds.length > 0) {
      await tx.requestApprovalStep.updateMany({
        where: {
          id: { in: intermediateSkippedIds },
          status: ApprovalStepStatus.WAITING,
        },
        data: {
          status: ApprovalStepStatus.SKIPPED,
          comment: skipAuditComment,
          actedAt: now,
        },
      });
    }

    await tx.requestApprovalStep.update({
      where: { id: targetStep.id },
      data: {
        status: ApprovalStepStatus.REJECTED,
        actedById: actor.id,
        comment: `[Từ chối vượt quyền] ${trimmedReason}`,
        actedAt: now,
      },
    });

    const updatedRequest = await tx.leaveRequest.update({
      where: { id: leaveRequest.id },
      data: {
        status: RequestStatus.REJECTED,
        currentStepOrder: null,
        completedAt: now,
      },
      include: {
        requester: {
          include: {
            role: true,
            department: true,
          },
        },
        approvalSteps: {
          orderBy: { stepOrder: "asc" },
          include: {
            approverRole: true,
            targetDepartment: true,
            actedBy: true,
          },
        },
      },
    });

    return {
      request: updatedRequest,
      rejectedStepName: targetStep.stepName,
      skippedCount: skippedSteps.length,
    };
  });
}
