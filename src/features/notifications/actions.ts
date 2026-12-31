"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireCurrentUser } from "@/lib/session";
import type { ActionResult } from "@/lib/action-result";

export async function markNotificationReadAction(
  notificationId: string
): Promise<ActionResult> {
  if (!notificationId) {
    return { success: false, error: "Invalid notification ID." };
  }

  try {
    const actor = await requireCurrentUser();
    await db.notification.updateMany({
      where: {
        id: notificationId,
        recipientId: actor.id,
        isRead: false,
      },
      data: { isRead: true },
    });

    revalidatePath("/", "layout");
    return { success: true, message: "OK" };
  } catch (error) {
    console.error("Lỗi đánh dấu đã đọc thông báo:", error);
    return { success: false, error: "Could not update notification." };
  }
}

export async function markAllNotificationsReadAction(): Promise<ActionResult> {
  try {
    const actor = await requireCurrentUser();
    await db.notification.updateMany({
      where: {
        recipientId: actor.id,
        isRead: false,
      },
      data: { isRead: true },
    });

    revalidatePath("/", "layout");
    return { success: true, message: "OK" };
  } catch (error) {
    console.error("Lỗi đánh dấu tất cả thông báo đã đọc:", error);
    return { success: false, error: "Could not mark all as read." };
  }
}
