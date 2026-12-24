import { AdminChangeType, ChangeRequestStatus } from "@prisma/client";
import { db } from "@/lib/db";

/**
 * Lấy danh sách đề xuất thay đổi quản trị (KHÔNG trả nguyên `payload` để tránh lộ passwordHash;
 * chỉ trích xuất an toàn `previewAvatarUrl` khi đề xuất là cập nhật ảnh đại diện).
 * - ADMIN: xem tất cả đề xuất (PENDING lên trước).
 * - GĐ / PGĐ: xem các đề xuất do chính mình gửi.
 */
export async function getAdminChangeRequests(options: {
  viewerId: string;
  isAdmin: boolean;
}) {
  const rows = await db.adminChangeRequest.findMany({
    where: options.isAdmin ? undefined : { requesterId: options.viewerId },
    select: {
      id: true,
      changeType: true,
      summary: true,
      payload: true,
      status: true,
      reviewNote: true,
      reviewedAt: true,
      createdAt: true,
      requester: {
        select: {
          id: true,
          employeeCode: true,
          name: true,
          role: { select: { code: true, name: true } },
        },
      },
      reviewer: {
        select: {
          id: true,
          name: true,
          role: { select: { code: true, name: true } },
        },
      },
    },
    orderBy: [{ createdAt: "desc" }],
    take: 100,
  });

  const sanitized = rows.map(({ payload, ...rest }) => {
    let previewAvatarUrl: string | null = null;
    if (
      rest.changeType === AdminChangeType.UPDATE_MY_PROFILE &&
      payload &&
      typeof payload === "object" &&
      !Array.isArray(payload) &&
      "avatarUrl" in payload &&
      typeof payload.avatarUrl === "string" &&
      (payload.avatarUrl.startsWith("data:image/jpeg;base64,") ||
        payload.avatarUrl.startsWith("data:image/png;base64,") ||
        payload.avatarUrl.startsWith("data:image/webp;base64,"))
    ) {
      previewAvatarUrl = payload.avatarUrl;
    }

    return {
      ...rest,
      previewAvatarUrl,
    };
  });

  // Đưa các yêu cầu PENDING lên đầu danh sách
  return sanitized.sort((a, b) => {
    if (
      a.status === ChangeRequestStatus.PENDING &&
      b.status !== ChangeRequestStatus.PENDING
    ) {
      return -1;
    }
    if (
      a.status !== ChangeRequestStatus.PENDING &&
      b.status === ChangeRequestStatus.PENDING
    ) {
      return 1;
    }
    return b.createdAt.getTime() - a.createdAt.getTime();
  });
}

export async function getPendingAdminChangeCount(): Promise<number> {
  return db.adminChangeRequest.count({
    where: { status: ChangeRequestStatus.PENDING },
  });
}

export type AdminChangeRequestListItem = Awaited<
  ReturnType<typeof getAdminChangeRequests>
>[number];
