import { db } from "@/lib/db";

/**
 * Lấy tối đa 25 thông báo gần nhất và tổng số chưa đọc của người dùng hiện tại.
 */
export async function getNotificationsForUser(userId: string) {
  const [items, unreadCount] = await Promise.all([
    db.notification.findMany({
      where: { recipientId: userId },
      select: {
        id: true,
        type: true,
        title: true,
        message: true,
        href: true,
        isRead: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    db.notification.count({
      where: { recipientId: userId, isRead: false },
    }),
  ]);

  return { items, unreadCount };
}

export type NotificationItem = Awaited<
  ReturnType<typeof getNotificationsForUser>
>["items"][number];
