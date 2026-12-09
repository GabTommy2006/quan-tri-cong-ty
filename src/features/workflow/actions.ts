"use server";

import { revalidatePath } from "next/cache";
import { requireCurrentUser } from "@/lib/session";
import { getUserPreferences } from "@/lib/preferences";
import type { ActionResult } from "@/lib/action-result";
import { approveStepSchema, rejectStepSchema } from "./schemas";
import { approveRequestStep, rejectRequestStep } from "./server/engine";
import { WorkflowError } from "./types";

function localizeApprovalError(error: WorkflowError, isEn: boolean): string {
  if (!isEn) return error.message;

  switch (error.code) {
    case "FORBIDDEN":
      return "You do not have permission to act on this approval step.";
    case "INVALID_STATE":
      return "This approval step was already processed. Please refresh the page.";
    case "REQUEST_NOT_FOUND":
      return "Leave request not found.";
    case "VALIDATION_ERROR":
      return "Please provide a valid rejection reason (min 3 characters).";
    case "NO_APPROVER_AVAILABLE":
      return "No eligible approver is available for the next step.";
    default:
      return error.message;
  }
}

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
  const { lang } = await getUserPreferences();
  const isEn = lang === "en";

  const parsed = approveStepSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: isEn
        ? "Invalid approval payload."
        : (parsed.error.issues[0]?.message ?? "Dữ liệu phê duyệt không hợp lệ."),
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

    const message = isEn
      ? result.isFullyApproved
        ? "Final approval completed. The leave request is now officially approved."
        : "Step approved. The request has been forwarded to the next approval level."
      : result.isFullyApproved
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
      return { success: false, error: localizeApprovalError(error, isEn) };
    }
    console.error("Lỗi khi phê duyệt đơn:", error);
    return {
      success: false,
      error: isEn
        ? "A system error occurred while approving the request."
        : "Đã xảy ra lỗi hệ thống khi xử lý phê duyệt đơn.",
    };
  }
}

export async function rejectLeaveRequestAction(input: {
  requestId: string;
  reason: string;
}): Promise<ActionResult<{ requestId: string }>> {
  const { lang } = await getUserPreferences();
  const isEn = lang === "en";

  const parsed = rejectStepSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: isEn
        ? "Please enter a rejection reason (min 3 characters)."
        : (parsed.error.issues[0]?.message ??
          "Vui lòng nhập lý do từ chối hợp lệ."),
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
      message: isEn
        ? "Leave request rejected. The approval workflow has stopped."
        : `Đã từ chối đơn ở bước "${result.rejectedStepName}". Luồng xét duyệt đã dừng lại.`,
      data: {
        requestId: result.request.id,
      },
    };
  } catch (error) {
    if (error instanceof WorkflowError) {
      return { success: false, error: localizeApprovalError(error, isEn) };
    }
    console.error("Lỗi khi từ chối đơn:", error);
    return {
      success: false,
      error: isEn
        ? "A system error occurred while rejecting the request."
        : "Đã xảy ra lỗi hệ thống khi từ chối đơn.",
    };
  }
}
