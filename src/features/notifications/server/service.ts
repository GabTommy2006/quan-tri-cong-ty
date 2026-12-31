import { ApproverScope, NotificationType } from "@prisma/client";
import { db } from "@/lib/db";
import { ROLE_CODES } from "@/features/organization/types";

export interface NotificationDraft {
  recipientId: string;
  type: NotificationType;
  title: string;
  message: string;
  href: string;
}

/**
 * Ghi danh sách thông báo an toàn (fail-safe): không bao giờ làm hỏng giao dịch nghiệp vụ chính.
 */
export async function createNotificationsSafe(
  drafts: NotificationDraft[]
): Promise<void> {
  if (drafts.length === 0) return;

  // Khử trùng người nhận trong cùng 1 đợt bắn thông báo
  const uniqueMap = new Map<string, NotificationDraft>();
  for (const d of drafts) {
    if (!d.recipientId) continue;
    uniqueMap.set(`${d.recipientId}:${d.type}:${d.href}`, d);
  }

  const data = Array.from(uniqueMap.values());
  if (data.length === 0) return;

  try {
    await db.notification.createMany({ data });
  } catch (error) {
    console.error("Không thể tạo thông báo nội bộ:", error);
  }
}

/**
 * Gửi thông báo "Có đơn mới cần duyệt" tới tất cả nhân sự đủ thẩm quyền ở bước chỉ định.
 */
export async function notifyApproversForStepSafe(params: {
  approverRoleId: string;
  scope: ApproverScope;
  targetDepartmentId: string | null;
  excludeUserId?: string;
  requesterName: string;
  stepName: string;
  requestId: string;
}): Promise<void> {
  try {
    const approvers = await db.user.findMany({
      where: {
        isActive: true,
        roleId: params.approverRoleId,
        ...(params.excludeUserId ? { id: { not: params.excludeUserId } } : {}),
        ...(params.scope === ApproverScope.SAME_DEPARTMENT &&
        params.targetDepartmentId
          ? { departmentId: params.targetDepartmentId }
          : {}),
      },
      select: { id: true },
    });

    if (approvers.length === 0) return;

    await createNotificationsSafe(
      approvers.map((approver) => ({
        recipientId: approver.id,
        type: NotificationType.NEW_APPROVAL_TASK,
        title: "Có đơn nghỉ phép chờ bạn phê duyệt",
        message: `${params.requesterName} vừa có đơn chuyển tới bước "${params.stepName}".`,
        href: `/requests/${params.requestId}`,
      }))
    );
  } catch (error) {
    console.error("Không thể gửi thông báo tới cấp duyệt:", error);
  }
}

/**
 * Gửi thông báo tới toàn bộ tài khoản Quản trị hệ thống (ADMIN) khi có đề xuất Maker–Checker mới.
 */
export async function notifySystemAdminsSafe(params: {
  summary: string;
  requesterName: string;
}): Promise<void> {
  try {
    const admins = await db.user.findMany({
      where: {
        isActive: true,
        role: { code: ROLE_CODES.ADMIN },
      },
      select: { id: true },
    });

    if (admins.length === 0) return;

    await createNotificationsSafe(
      admins.map((admin) => ({
        recipientId: admin.id,
        type: NotificationType.ADMIN_PROPOSAL_SUBMITTED,
        title: "Có đề xuất quản trị mới chờ duyệt",
        message: `${params.requesterName}: ${params.summary}`,
        href: "/admin/approvals",
      }))
    );
  } catch (error) {
    console.error("Không thể gửi thông báo tới ADMIN:", error);
  }
}
