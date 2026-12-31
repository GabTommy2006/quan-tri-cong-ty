"use server";

import { revalidatePath } from "next/cache";
import { AdminChangeType, ApproverScope, NotificationType } from "@prisma/client";
import { db } from "@/lib/db";
import {
  createNotificationsSafe,
  notifyApproversForStepSafe,
  notifySystemAdminsSafe,
} from "@/features/notifications/server/service";
import {
  canUserManageOrganization,
  isSystemAdmin,
  requireCurrentUser,
} from "@/lib/session";
import { getUserPreferences } from "@/lib/preferences";
import type { ActionResult } from "@/lib/action-result";
import {
  activateWorkflowVersionSchema,
  approveStepSchema,
  overrideDecisionSchema,
  publishWorkflowVersionSchema,
  rejectStepSchema,
} from "./schemas";
import {
  approveRequestStep,
  overrideApproveRequestStep,
  overrideRejectRequestStep,
  rejectRequestStep,
} from "./server/engine";
import { WORKFLOW_CODES, WorkflowError } from "./types";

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

    if (result.isFullyApproved) {
      await createNotificationsSafe([
        {
          recipientId: result.request.requesterId,
          type: NotificationType.LEAVE_APPROVED,
          title: "Đơn nghỉ phép đã được phê duyệt hoàn tất",
          message: `${actor.name} đã phê duyệt bước cuối (${result.approvedStepName}). Đơn của bạn đã chính thức có hiệu lực.`,
          href: `/requests/${result.request.id}`,
        },
      ]);
    } else {
      const nextStep = result.request.approvalSteps.find(
        (step) => step.status === "CURRENT"
      );
      if (nextStep) {
        const isFinalStep =
          nextStep.stepOrder ===
          result.request.approvalSteps[result.request.approvalSteps.length - 1]
            ?.stepOrder;
        await notifyApproversForStepSafe({
          approverRoleId: nextStep.approverRoleId,
          scope: nextStep.scope,
          targetDepartmentId: nextStep.targetDepartmentId,
          excludeUserId: isFinalStep ? undefined : result.request.requesterId,
          requesterName: result.request.requester.name,
          stepName: nextStep.stepName,
          requestId: result.request.id,
        });
      }
    }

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

    await createNotificationsSafe([
      {
        recipientId: result.request.requesterId,
        type: NotificationType.LEAVE_REJECTED,
        title: "Đơn nghỉ phép bị từ chối",
        message: `${actor.name} đã từ chối đơn ở bước "${result.rejectedStepName}". Lý do: ${parsed.data.reason}`,
        href: `/requests/${result.request.id}`,
      },
    ]);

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

export async function overrideApproveLeaveRequestAction(input: {
  requestId: string;
  reason: string;
}): Promise<
  ActionResult<{
    requestId: string;
    isFullyApproved: boolean;
    nextStepName: string | null;
  }>
> {
  const { lang } = await getUserPreferences();
  const isEn = lang === "en";

  const parsed = overrideDecisionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: isEn
        ? "Please enter an override reason (min 3 characters)."
        : (parsed.error.issues[0]?.message ??
          "Vui lòng nhập lý do duyệt vượt quyền tối thiểu 3 ký tự."),
    };
  }

  try {
    const actor = await requireCurrentUser();
    const result = await overrideApproveRequestStep({
      requestId: parsed.data.requestId,
      actorId: actor.id,
      reason: parsed.data.reason,
    });

    await createNotificationsSafe([
      {
        recipientId: result.request.requesterId,
        type: result.isFullyApproved
          ? NotificationType.LEAVE_APPROVED
          : NotificationType.LEAVE_OVERRIDDEN,
        title: result.isFullyApproved
          ? "Đơn nghỉ phép được duyệt vượt quyền hoàn tất"
          : "Đơn nghỉ phép được cấp trên duyệt vượt quyền",
        message: result.isFullyApproved
          ? `${actor.name} đã duyệt vượt quyền hoàn tất đơn của bạn (${result.skippedCount} bước cấp dưới được bỏ qua).`
          : `${actor.name} đã duyệt vượt quyền ở bước "${result.approvedStepName}". Đơn đã chuyển lên bước "${result.nextStepName}".`,
        href: `/requests/${result.request.id}`,
      },
    ]);

    if (!result.isFullyApproved) {
      const nextStep = result.request.approvalSteps.find(
        (step) => step.status === "CURRENT"
      );
      if (nextStep) {
        const isFinalStep =
          nextStep.stepOrder ===
          result.request.approvalSteps[result.request.approvalSteps.length - 1]
            ?.stepOrder;
        await notifyApproversForStepSafe({
          approverRoleId: nextStep.approverRoleId,
          scope: nextStep.scope,
          targetDepartmentId: nextStep.targetDepartmentId,
          excludeUserId: isFinalStep ? undefined : result.request.requesterId,
          requesterName: result.request.requester.name,
          stepName: nextStep.stepName,
          requestId: result.request.id,
        });
      }
    }

    revalidatePath("/");
    revalidatePath("/requests");
    revalidatePath(`/requests/${parsed.data.requestId}`);
    revalidatePath("/approvals");
    revalidatePath("/monitor");

    const message = isEn
      ? result.isFullyApproved
        ? `Override approved (${result.skippedCount} lower step(s) skipped). The leave request is now officially approved.`
        : `Override approved (${result.skippedCount} lower step(s) skipped). Forwarded to the next level.`
      : result.isFullyApproved
        ? `Đã phê duyệt vượt quyền hoàn tất (${result.skippedCount} bước cấp dưới được bỏ qua). Đơn chính thức có hiệu lực.`
        : `Đã phê duyệt vượt quyền ở bước "${result.approvedStepName}" (bỏ qua ${result.skippedCount} bước cấp dưới). Đơn đã chuyển lên bước "${result.nextStepName}".`;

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
    console.error("Lỗi khi duyệt vượt quyền:", error);
    return {
      success: false,
      error: isEn
        ? "A system error occurred while processing the override approval."
        : "Đã xảy ra lỗi hệ thống khi xử lý duyệt vượt quyền.",
    };
  }
}

export async function overrideRejectLeaveRequestAction(input: {
  requestId: string;
  reason: string;
}): Promise<ActionResult<{ requestId: string }>> {
  const { lang } = await getUserPreferences();
  const isEn = lang === "en";

  const parsed = overrideDecisionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: isEn
        ? "Please enter an override rejection reason (min 3 characters)."
        : (parsed.error.issues[0]?.message ??
          "Vui lòng nhập lý do từ chối vượt quyền tối thiểu 3 ký tự."),
    };
  }

  try {
    const actor = await requireCurrentUser();
    const result = await overrideRejectRequestStep({
      requestId: parsed.data.requestId,
      actorId: actor.id,
      reason: parsed.data.reason,
    });

    await createNotificationsSafe([
      {
        recipientId: result.request.requesterId,
        type: NotificationType.LEAVE_REJECTED,
        title: "Đơn nghỉ phép bị từ chối vượt quyền",
        message: `${actor.name} đã từ chối vượt quyền ở bước "${result.rejectedStepName}". Lý do: ${parsed.data.reason}`,
        href: `/requests/${result.request.id}`,
      },
    ]);

    revalidatePath("/");
    revalidatePath("/requests");
    revalidatePath(`/requests/${parsed.data.requestId}`);
    revalidatePath("/approvals");
    revalidatePath("/monitor");

    return {
      success: true,
      message: isEn
        ? `Override rejected (${result.skippedCount} lower step(s) skipped). The approval workflow has stopped.`
        : `Đã từ chối vượt quyền ở bước "${result.rejectedStepName}" (bỏ qua ${result.skippedCount} bước cấp dưới). Luồng duyệt đã dừng lại.`,
      data: {
        requestId: result.request.id,
      },
    };
  } catch (error) {
    if (error instanceof WorkflowError) {
      return { success: false, error: localizeApprovalError(error, isEn) };
    }
    console.error("Lỗi khi từ chối vượt quyền:", error);
    return {
      success: false,
      error: isEn
        ? "A system error occurred while processing the override rejection."
        : "Đã xảy ra lỗi hệ thống khi xử lý từ chối vượt quyền.",
    };
  }
}

function revalidateWorkflowPaths() {
  revalidatePath("/");
  revalidatePath("/admin/approvals");
  revalidatePath("/admin/workflows");
  revalidatePath("/requests/new");
  revalidatePath("/requests");
  revalidatePath("/approvals");
  revalidatePath("/monitor");
}

/**
 * Phát hành phiên bản quy trình mới (v1 -> v2 -> v3...) trong 1 Transaction an toàn.
 * Các đơn cũ đang chạy giữ nguyên snapshot bước cũ; đơn mới sẽ chạy theo phiên bản mới.
 */
export async function publishWorkflowVersionAction(input: {
  name: string;
  description?: string | null;
  steps: Array<{
    name: string;
    approverRoleId: string;
    scope: ApproverScope;
  }>;
}): Promise<ActionResult<{ id: string; version: number }>> {
  const { lang } = await getUserPreferences();
  const isEn = lang === "en";

  const actor = await requireCurrentUser();
  if (!canUserManageOrganization(actor)) {
    return {
      success: false,
      error: isEn
        ? "Only Directors and Deputy Directors can manage approval workflows."
        : "Chỉ Giám đốc và Phó Giám đốc mới có quyền thiết kế quy trình phê duyệt.",
    };
  }

  const parsed = publishWorkflowVersionSchema.safeParse({
    code: WORKFLOW_CODES.LEAVE_REQUEST,
    ...input,
  });

  if (!parsed.success) {
    return {
      success: false,
      error: isEn
        ? "Invalid workflow configuration. Ensure every step has a name and role."
        : (parsed.error.issues[0]?.message ?? "Cấu hình quy trình không hợp lệ."),
    };
  }

  const { code, name, description, steps } = parsed.data;

  try {
    const roleIds = Array.from(new Set(steps.map((s) => s.approverRoleId)));
    const roles = await db.role.findMany({
      where: { id: { in: roleIds } },
      select: {
        id: true,
        code: true,
        name: true,
        _count: {
          select: {
            users: {
              where: { isActive: true },
            },
          },
        },
      },
    });

    if (roles.length !== roleIds.length) {
      return {
        success: false,
        error: isEn
          ? "One or more selected roles no longer exist."
          : "Một hoặc nhiều chức vụ được chọn không tồn tại trong hệ thống.",
      };
    }

    const finalStep = steps[steps.length - 1];
    const finalRole = roles.find((r) => r.id === finalStep.approverRoleId);
    if (!finalRole || finalRole._count.users === 0) {
      return {
        success: false,
        error: isEn
          ? "The final approval step must have at least one active employee assigned to that role."
          : `Bước phê duyệt cuối cùng (${finalRole?.name ?? ""}) hiện chưa có nhân sự nào đang hoạt động.`,
      };
    }

    if (!isSystemAdmin(actor)) {
      const roleCodeMap = new Map(roles.map((r) => [r.id, r.code]));
      const stepChain = steps
        .map((s) => roleCodeMap.get(s.approverRoleId) ?? "?")
        .join(" → ");

      const summary = `Phát hành quy trình mới: "${name}" (${steps.length} bước: ${stepChain})`;
      await db.adminChangeRequest.create({
        data: {
          requesterId: actor.id,
          changeType: AdminChangeType.PUBLISH_WORKFLOW,
          summary,
          payload: {
            code,
            name,
            description: description || null,
            steps,
          },
        },
      });

      await notifySystemAdminsSafe({
        requesterName: actor.name,
        summary,
      });

      revalidateWorkflowPaths();
      return {
        success: true,
        message: isEn
          ? "Workflow proposal submitted. Waiting for System Admin approval."
          : "Đã gửi đề xuất phát hành quy trình mới. Vui lòng chờ Quản trị hệ thống (ADMIN) phê duyệt.",
      };
    }

    const created = await db.$transaction(async (tx) => {
      // Khóa toàn bộ các phiên bản của mã quy trình này để cấp số version mới không bị đụng độ
      await tx.$queryRaw`
        SELECT id FROM "Workflow" WHERE code = ${code} FOR UPDATE
      `;

      const latest = await tx.workflow.findFirst({
        where: { code },
        orderBy: { version: "desc" },
        select: { version: true },
      });

      const nextVersion = (latest?.version ?? 0) + 1;

      await tx.workflow.updateMany({
        where: { code, isActive: true },
        data: { isActive: false },
      });

      return tx.workflow.create({
        data: {
          code,
          name,
          description: description || null,
          version: nextVersion,
          isActive: true,
          steps: {
            create: steps.map((step, index) => ({
              stepOrder: index + 1,
              name: step.name,
              approverRoleId: step.approverRoleId,
              scope: step.scope,
            })),
          },
        },
        select: {
          id: true,
          version: true,
        },
      });
    });

    revalidateWorkflowPaths();

    return {
      success: true,
      message: isEn
        ? `Published and activated workflow v${created.version}. New leave requests will follow this version.`
        : `Đã phát hành và kích hoạt quy trình phiên bản v${created.version}. Đơn nộp mới sẽ áp dụng luồng này ngay lập tức.`,
      data: created,
    };
  } catch (error) {
    console.error("Lỗi phát hành phiên bản quy trình:", error);
    return {
      success: false,
      error: isEn
        ? "Could not publish the new workflow version."
        : "Không thể phát hành phiên bản quy trình mới. Vui lòng thử lại.",
    };
  }
}

/**
 * Kích hoạt lại một phiên bản quy trình đã có (Rollback / Switch active version).
 */
export async function activateWorkflowVersionAction(input: {
  workflowId: string;
}): Promise<ActionResult<{ id: string; version: number }>> {
  const { lang } = await getUserPreferences();
  const isEn = lang === "en";

  const actor = await requireCurrentUser();
  if (!canUserManageOrganization(actor)) {
    return {
      success: false,
      error: isEn
        ? "Only Directors and Deputy Directors can switch workflow versions."
        : "Chỉ Giám đốc và Phó Giám đốc mới có quyền chuyển phiên bản quy trình.",
    };
  }

  const parsed = activateWorkflowVersionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: isEn
        ? "Invalid workflow version."
        : (parsed.error.issues[0]?.message ?? "Mã phiên bản không hợp lệ."),
    };
  }

  try {
    const target = await db.workflow.findUnique({
      where: { id: parsed.data.workflowId },
      select: {
        id: true,
        code: true,
        version: true,
        isActive: true,
        steps: {
          orderBy: { stepOrder: "desc" },
          take: 1,
          select: {
            approverRole: {
              select: {
                name: true,
                _count: {
                  select: {
                    users: { where: { isActive: true } },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!target) {
      return {
        success: false,
        error: isEn
          ? "Workflow version not found."
          : "Không tìm thấy phiên bản quy trình.",
      };
    }

    const finalStepRole = target.steps[0]?.approverRole;
    if (!finalStepRole || finalStepRole._count.users === 0) {
      return {
        success: false,
        error: isEn
          ? "Cannot activate this version because its final approval step has no active employees."
          : `Không thể kích hoạt phiên bản v${target.version} vì bước chốt cuối (${finalStepRole?.name ?? "?"}) hiện không có nhân sự nào đang hoạt động.`,
      };
    }

    if (target.isActive) {
      return {
        success: true,
        message: isEn
          ? `Workflow v${target.version} is already active.`
          : `Phiên bản v${target.version} hiện đang được kích hoạt.`,
        data: { id: target.id, version: target.version },
      };
    }

    if (!isSystemAdmin(actor)) {
      const summary = `Kích hoạt lại quy trình phiên bản v${target.version}`;
      await db.adminChangeRequest.create({
        data: {
          requesterId: actor.id,
          changeType: AdminChangeType.ACTIVATE_WORKFLOW,
          summary,
          payload: {
            workflowId: target.id,
          },
        },
      });

      await notifySystemAdminsSafe({
        requesterName: actor.name,
        summary,
      });

      revalidateWorkflowPaths();
      return {
        success: true,
        message: isEn
          ? `Request to activate workflow v${target.version} submitted for System Admin approval.`
          : `Đã gửi đề xuất kích hoạt lại quy trình v${target.version}. Vui lòng chờ Quản trị hệ thống (ADMIN) phê duyệt.`,
      };
    }

    await db.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT id FROM "Workflow" WHERE code = ${target.code} FOR UPDATE
      `;

      await tx.workflow.updateMany({
        where: { code: target.code, isActive: true },
        data: { isActive: false },
      });

      await tx.workflow.update({
        where: { id: target.id },
        data: { isActive: true },
      });
    });

    revalidateWorkflowPaths();

    return {
      success: true,
      message: isEn
        ? `Switched active workflow to v${target.version}.`
        : `Đã kích hoạt lại quy trình phiên bản v${target.version}.`,
      data: { id: target.id, version: target.version },
    };
  } catch (error) {
    console.error("Lỗi kích hoạt phiên bản quy trình:", error);
    return {
      success: false,
      error: isEn
        ? "Could not switch workflow version."
        : "Không thể chuyển đổi phiên bản quy trình.",
    };
  }
}
