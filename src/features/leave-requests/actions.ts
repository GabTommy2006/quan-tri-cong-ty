"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireCurrentUser } from "@/lib/session";
import type { ActionResult } from "@/features/organization/actions";
import {
  cancelLeaveRequest,
  submitLeaveRequestWorkflow,
} from "@/features/workflow/server/engine";
import { WorkflowError } from "@/features/workflow/types";
import {
  calculateInclusiveDays,
  createLeaveRequestSchema,
  type CreateLeaveRequestPayload,
} from "./schemas";

export async function createLeaveRequestAction(
  payload: CreateLeaveRequestPayload
): Promise<ActionResult<{ requestId: string }>> {
  const parsed = createLeaveRequestSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Thông tin đơn nghỉ phép chưa hợp lệ.",
    };
  }

  try {
    const requester = await requireCurrentUser();
    const { startDate, endDate, totalDays } = calculateInclusiveDays(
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

    revalidatePath("/");
    revalidatePath("/requests");
    revalidatePath("/approvals");

    return {
      success: true,
      message: currentStep
        ? `Đã nộp đơn thành công. Đơn đang chờ ở bước "${currentStep.stepName}".`
        : "Đã nộp đơn xin nghỉ phép thành công.",
      data: {
        requestId: createdRequest.id,
      },
    };
  } catch (error) {
    if (error instanceof WorkflowError) {
      return { success: false, error: error.message };
    }
    console.error("Lỗi khi tạo đơn xin nghỉ phép:", error);
    return {
      success: false,
      error: "Đã xảy ra lỗi hệ thống khi nộp đơn xin nghỉ phép.",
    };
  }
}

const cancelSchema = z.object({
  requestId: z.string().min(1, "Mã đơn không hợp lệ."),
});

export async function cancelLeaveRequestAction(
  requestId: string
): Promise<ActionResult<{ requestId: string }>> {
  const parsed = cancelSchema.safeParse({ requestId });
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Mã đơn không hợp lệ.",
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
      message: "Đã hủy đơn xin nghỉ phép.",
      data: {
        requestId: parsed.data.requestId,
      },
    };
  } catch (error) {
    if (error instanceof WorkflowError) {
      return { success: false, error: error.message };
    }
    console.error("Lỗi khi hủy đơn:", error);
    return {
      success: false,
      error: "Đã xảy ra lỗi hệ thống khi hủy đơn.",
    };
  }
}
