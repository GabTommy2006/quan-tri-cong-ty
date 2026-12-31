"use server";

import { revalidatePath } from "next/cache";
import { ChangeRequestStatus, NotificationType, Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "@/lib/db";
import { createNotificationsSafe } from "@/features/notifications/server/service";
import { isSystemAdmin, requireCurrentUser } from "@/lib/session";
import { getUserPreferences } from "@/lib/preferences";
import type { ActionResult } from "@/lib/action-result";
import {
  AdminChangeExecutionError,
  executeAdminChangePayload,
} from "./server/executor";

const approveSchema = z.object({
  changeRequestId: z.string().min(1),
  reviewNote: z.string().trim().max(300).optional(),
});

const rejectSchema = z.object({
  changeRequestId: z.string().min(1),
  reviewNote: z
    .string()
    .trim()
    .min(3, "Vui lòng nhập lý do từ chối tối thiểu 3 ký tự.")
    .max(300, "Lý do từ chối tối đa 300 ký tự."),
});

function revalidateAllAdminPaths() {
  revalidatePath("/", "layout");
  revalidatePath("/admin/approvals");
  revalidatePath("/admin/organization");
  revalidatePath("/admin/workflows");
  revalidatePath("/approvals");
  revalidatePath("/monitor");
  revalidatePath("/requests");
  revalidatePath("/requests/new");
}

export async function approveAdminChangeAction(input: {
  changeRequestId: string;
  reviewNote?: string;
}): Promise<ActionResult> {
  const [actor, { lang }] = await Promise.all([
    requireCurrentUser(),
    getUserPreferences(),
  ]);
  const isEn = lang === "en";

  if (!isSystemAdmin(actor)) {
    return {
      success: false,
      error: isEn
        ? "Only System Admins can approve configuration change requests."
        : "Chỉ tài khoản Quản trị hệ thống (ADMIN) mới có quyền phê duyệt đề xuất thay đổi.",
    };
  }

  const parsed = approveSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: isEn ? "Invalid request." : "Yêu cầu phê duyệt không hợp lệ.",
    };
  }

  try {
    const approvedReq = await db.$transaction(async (tx) => {
      const changeReq = await tx.adminChangeRequest.findUnique({
        where: { id: parsed.data.changeRequestId },
      });

      if (!changeReq) {
        throw new AdminChangeExecutionError(
          isEn ? "Change request not found." : "Không tìm thấy đề xuất thay đổi."
        );
      }

      const lockResult = await tx.adminChangeRequest.updateMany({
        where: {
          id: changeReq.id,
          status: ChangeRequestStatus.PENDING,
        },
        data: {
          status: ChangeRequestStatus.APPROVED,
          reviewerId: actor.id,
          reviewNote: parsed.data.reviewNote || null,
          reviewedAt: new Date(),
        },
      });

      if (lockResult.count === 0) {
        throw new AdminChangeExecutionError(
          isEn
            ? "This change request has already been processed."
            : "Đề xuất này đã được xử lý trước đó."
        );
      }

      await executeAdminChangePayload(
        tx,
        changeReq.changeType,
        changeReq.payload
      );

      return changeReq;
    });

    await createNotificationsSafe([
      {
        recipientId: approvedReq.requesterId,
        type: NotificationType.ADMIN_PROPOSAL_APPROVED,
        title: "Đề xuất quản trị đã được ADMIN phê duyệt",
        message: parsed.data.reviewNote
          ? `${approvedReq.summary} — Ghi chú: ${parsed.data.reviewNote}`
          : `${approvedReq.summary} đã được áp dụng vào hệ thống.`,
        href: "/admin/approvals",
      },
    ]);

    revalidateAllAdminPaths();
    return {
      success: true,
      message: isEn
        ? "Change request approved and applied immediately."
        : "Đã phê duyệt và áp dụng thay đổi vào hệ thống.",
    };
  } catch (error) {
    if (error instanceof AdminChangeExecutionError) {
      return { success: false, error: error.message };
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return {
        success: false,
        error: isEn
          ? "Cannot apply because a unique code or email already exists."
          : "Không thể áp dụng do mã hoặc email trong đề xuất đã tồn tại trong hệ thống.",
      };
    }
    console.error("Lỗi phê duyệt đề xuất quản trị:", error);
    return {
      success: false,
      error: isEn
        ? "Could not apply this change request."
        : "Không thể áp dụng đề xuất thay đổi lúc này.",
    };
  }
}

export async function rejectAdminChangeAction(input: {
  changeRequestId: string;
  reviewNote: string;
}): Promise<ActionResult> {
  const [actor, { lang }] = await Promise.all([
    requireCurrentUser(),
    getUserPreferences(),
  ]);
  const isEn = lang === "en";

  if (!isSystemAdmin(actor)) {
    return {
      success: false,
      error: isEn
        ? "Only System Admins can reject configuration change requests."
        : "Chỉ tài khoản Quản trị hệ thống (ADMIN) mới có quyền từ chối đề xuất thay đổi.",
    };
  }

  const parsed = rejectSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: isEn
        ? "Please provide a rejection reason (min 3 characters)."
        : (parsed.error.issues[0]?.message ??
          "Vui lòng nhập lý do từ chối tối thiểu 3 ký tự."),
    };
  }

  try {
    const existingReq = await db.adminChangeRequest.findUnique({
      where: { id: parsed.data.changeRequestId },
      select: { requesterId: true, summary: true },
    });

    const result = await db.adminChangeRequest.updateMany({
      where: {
        id: parsed.data.changeRequestId,
        status: ChangeRequestStatus.PENDING,
      },
      data: {
        status: ChangeRequestStatus.REJECTED,
        reviewerId: actor.id,
        reviewNote: parsed.data.reviewNote,
        reviewedAt: new Date(),
      },
    });

    if (result.count === 0) {
      return {
        success: false,
        error: isEn
          ? "This change request has already been processed."
          : "Đề xuất này đã được xử lý trước đó.",
      };
    }

    if (existingReq) {
      await createNotificationsSafe([
        {
          recipientId: existingReq.requesterId,
          type: NotificationType.ADMIN_PROPOSAL_REJECTED,
          title: "Đề xuất quản trị bị ADMIN từ chối",
          message: `${existingReq.summary} — Lý do: ${parsed.data.reviewNote}`,
          href: "/admin/approvals",
        },
      ]);
    }

    revalidateAllAdminPaths();
    return {
      success: true,
      message: isEn
        ? "Change request rejected."
        : "Đã từ chối đề xuất thay đổi.",
    };
  } catch (error) {
    console.error("Lỗi từ chối đề xuất quản trị:", error);
    return {
      success: false,
      error: isEn
        ? "Could not reject this change request."
        : "Không thể từ chối đề xuất lúc này.",
    };
  }
}
