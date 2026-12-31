"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isSystemAdmin, requireCurrentUser } from "@/lib/session";
import { getUserPreferences } from "@/lib/preferences";
import type { ActionResult } from "@/lib/action-result";
import {
  cancelLeaveRequest,
  submitLeaveRequestWorkflow,
  updatePendingLeaveRequest,
} from "@/features/workflow/server/engine";
import { notifyApproversForStepSafe } from "@/features/notifications/server/service";
import { WorkflowError } from "@/features/workflow/types";
import {
  calculateWorkingDays,
  createLeaveRequestSchema,
  type CreateLeaveRequestPayload,
} from "./schemas";

function localizeWorkflowError(error: WorkflowError, isEn: boolean): string {
  if (!isEn) return error.message;

  switch (error.code) {
    case "VALIDATION_ERROR":
      return error.message.includes("trùng")
        ? "Selected dates overlap with another pending or approved leave request."
        : "Leave request details are invalid.";
    case "FORBIDDEN":
      return "You do not have permission to perform this action.";
    case "INVALID_STATE":
      return "This request has already changed status and cannot be updated.";
    case "REQUEST_NOT_FOUND":
      return "Leave request not found.";
    case "WORKFLOW_NOT_FOUND":
      return "No active approval workflow is configured.";
    case "NO_APPROVER_AVAILABLE":
      return "No eligible approver is available for the final step.";
    default:
      return error.message;
  }
}

export async function createLeaveRequestAction(
  payload: CreateLeaveRequestPayload
): Promise<ActionResult<{ requestId: string }>> {
  const { lang } = await getUserPreferences();
  const isEn = lang === "en";

  const parsed = createLeaveRequestSchema.safeParse(payload);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message;
    return {
      success: false,
      error: isEn
        ? "Please check your leave dates (excluding weekends) and enter a reason (min 5 characters)."
        : (firstIssue ?? "Thông tin đơn nghỉ phép chưa hợp lệ."),
    };
  }

  try {
    const requester = await requireCurrentUser();
    if (isSystemAdmin(requester)) {
      return {
        success: false,
        error: isEn
          ? "System Admin accounts cannot submit personal leave requests."
          : "Tài khoản Quản trị hệ thống không được nộp đơn xin nghỉ phép cá nhân.",
      };
    }
    const { startDate, endDate, totalDays } = calculateWorkingDays(
      parsed.data.startDate,
      parsed.data.endDate
    );

    const createdRequest = await submitLeaveRequestWorkflow({
      requesterId: requester.id,
      leaveType: parsed.data.leaveType,
      startDate,
      endDate,
      totalDays,
      reason: parsed.data.reason,
    });

    const currentStep = createdRequest.approvalSteps.find(
      (step) => step.status === "CURRENT"
    );

    if (currentStep) {
      const isFinalStep =
        currentStep.stepOrder ===
        createdRequest.approvalSteps[createdRequest.approvalSteps.length - 1]
          ?.stepOrder;
      await notifyApproversForStepSafe({
        approverRoleId: currentStep.approverRoleId,
        scope: currentStep.scope,
        targetDepartmentId: currentStep.targetDepartmentId,
        excludeUserId: isFinalStep ? undefined : requester.id,
        requesterName: requester.name,
        stepName: currentStep.stepName,
        requestId: createdRequest.id,
      });
    }

    revalidatePath("/");
    revalidatePath("/requests");
    revalidatePath("/approvals");

    return {
      success: true,
      message: isEn
        ? "Leave request submitted successfully."
        : currentStep
          ? `Đã nộp đơn thành công. Đơn đang chờ ở bước "${currentStep.stepName}".`
          : "Đã nộp đơn xin nghỉ phép thành công.",
      data: {
        requestId: createdRequest.id,
      },
    };
  } catch (error) {
    if (error instanceof WorkflowError) {
      return { success: false, error: localizeWorkflowError(error, isEn) };
    }
    console.error("Lỗi khi tạo đơn xin nghỉ phép:", error);
    return {
      success: false,
      error: isEn
        ? "A system error occurred while submitting your request."
        : "Đã xảy ra lỗi hệ thống khi nộp đơn xin nghỉ phép.",
    };
  }
}

const cancelSchema = z.object({
  requestId: z.string().min(1),
});

export async function cancelLeaveRequestAction(
  requestId: string
): Promise<ActionResult<{ requestId: string }>> {
  const { lang } = await getUserPreferences();
  const isEn = lang === "en";

  const parsed = cancelSchema.safeParse({ requestId });
  if (!parsed.success) {
    return {
      success: false,
      error: isEn ? "Invalid request ID." : "Mã đơn không hợp lệ.",
    };
  }

  try {
    const actor = await requireCurrentUser();
    await cancelLeaveRequest({
      requestId: parsed.data.requestId,
      actorId: actor.id,
    });

    revalidatePath("/");
    revalidatePath("/requests");
    revalidatePath(`/requests/${parsed.data.requestId}`);
    revalidatePath("/approvals");

    return {
      success: true,
      message: isEn
        ? "Leave request cancelled."
        : "Đã hủy đơn xin nghỉ phép.",
      data: {
        requestId: parsed.data.requestId,
      },
    };
  } catch (error) {
    if (error instanceof WorkflowError) {
      return { success: false, error: localizeWorkflowError(error, isEn) };
    }
    console.error("Lỗi khi hủy đơn:", error);
    return {
      success: false,
      error: isEn
        ? "A system error occurred while cancelling the request."
        : "Đã xảy ra lỗi hệ thống khi hủy đơn.",
    };
  }
}

export async function updateLeaveRequestAction(
  requestId: string,
  payload: CreateLeaveRequestPayload
): Promise<ActionResult<{ requestId: string }>> {
  const { lang } = await getUserPreferences();
  const isEn = lang === "en";

  if (!requestId) {
    return {
      success: false,
      error: isEn ? "Invalid request ID." : "Mã đơn không hợp lệ.",
    };
  }

  const parsed = createLeaveRequestSchema.safeParse(payload);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message;
    return {
      success: false,
      error: isEn
        ? "Please check your leave dates (excluding weekends) and enter a reason (min 5 characters)."
        : (firstIssue ?? "Thông tin đơn nghỉ phép chưa hợp lệ."),
    };
  }

  try {
    const actor = await requireCurrentUser();
    const { startDate, endDate, totalDays } = calculateWorkingDays(
      parsed.data.startDate,
      parsed.data.endDate
    );

    await updatePendingLeaveRequest({
      requestId,
      actorId: actor.id,
      leaveType: parsed.data.leaveType,
      startDate,
      endDate,
      totalDays,
      reason: parsed.data.reason,
    });

    revalidatePath("/");
    revalidatePath("/requests");
    revalidatePath(`/requests/${requestId}`);
    revalidatePath("/approvals");
    revalidatePath("/monitor");

    return {
      success: true,
      message: isEn
        ? "Leave request updated successfully."
        : "Đã cập nhật đơn xin nghỉ phép thành công.",
      data: { requestId },
    };
  } catch (error) {
    if (error instanceof WorkflowError) {
      return { success: false, error: localizeWorkflowError(error, isEn) };
    }
    console.error("Lỗi khi chỉnh sửa đơn:", error);
    return {
      success: false,
      error: isEn
        ? "A system error occurred while updating your request."
        : "Đã xảy ra lỗi hệ thống khi cập nhật đơn xin nghỉ phép.",
    };
  }
}
