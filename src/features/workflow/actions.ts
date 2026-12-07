"use server";

import { revalidatePath } from "next/cache";
import { requireCurrentUser } from "@/lib/session";
import type { ActionResult } from "@/features/organization/actions";
import { approveStepSchema, rejectStepSchema } from "./schemas";
import { approveRequestStep, rejectRequestStep } from "./server/engine";
import { WorkflowError } from "./types";

export async function approveLeaveRequestAction(input: {
  requestId: string;
  comment?: string;
}): Promise<
  ActionResult<{
    requestId: string;
    isFullyApproved: boolean;
    nextStepName: string | null;
  }>
> {
  const parsed = approveStepSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Dữ liệu phê duyệt không hợp lệ.",
    };
  }

  try {
    const actor = await requireCurrentUser();
    const result = await approveRequestStep({
      requestId: parsed.data.requestId,
      actorId: actor.id,
      comment: parsed.data.comment,
    });

    revalidatePath("/");
    revalidatePath("/requests");
    revalidatePath(`/requests/${parsed.data.requestId}`);
    revalidatePath("/approvals");

    const message = result.isFullyApproved
      ? `Đã phê duyệt hoàn tất bước cuối (${result.approvedStepName}). Đơn xin nghỉ phép chính thức có hiệu lực.`
      : `Đã phê duyệt bước "${result.approvedStepName}". Đơn đã chuyển lên bước "${result.nextStepName}".`;

    return {
      success: true,
      message,
      data: {
        requestId: result.request.id,
        isFullyApproved: result.isFullyApproved,
        nextStepName: result.nextStepName,
      },
    };
  } catch (error) {
    if (error instanceof WorkflowError) {
      return { success: false, error: error.message };
    }
    console.error("Lỗi khi phê duyệt đơn:", error);
    return {
      success: false,
      error: "Đã xảy ra lỗi hệ thống khi xử lý phê duyệt đơn.",
    };
  }
}

export async function rejectLeaveRequestAction(input: {
  requestId: string;
  reason: string;
}): Promise<ActionResult<{ requestId: string }>> {
  const parsed = rejectStepSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Vui lòng nhập lý do từ chối hợp lệ.",
    };
  }

  try {
    const actor = await requireCurrentUser();
    const result = await rejectRequestStep({
      requestId: parsed.data.requestId,
      actorId: actor.id,
      reason: parsed.data.reason,
    });

    revalidatePath("/");
    revalidatePath("/requests");
    revalidatePath(`/requests/${parsed.data.requestId}`);
    revalidatePath("/approvals");

    return {
      success: true,
      message: `Đã từ chối đơn ở bước "${result.rejectedStepName}". Luồng xét duyệt đã dừng lại.`,
      data: {
        requestId: result.request.id,
      },
    };
  } catch (error) {
    if (error instanceof WorkflowError) {
      return { success: false, error: error.message };
    }
    console.error("Lỗi khi từ chối đơn:", error);
    return {
      success: false,
      error: "Đã xảy ra lỗi hệ thống khi từ chối đơn.",
    };
  }
}
