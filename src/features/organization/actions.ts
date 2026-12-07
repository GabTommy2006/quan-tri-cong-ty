"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { DEMO_USER_COOKIE } from "@/lib/session";
import { getUserWithContextById } from "./server/queries";

const switchUserSchema = z.object({
  userId: z.string().min(1, "Mã người dùng không hợp lệ."),
});

export type ActionResult<T = undefined> =
  | { success: true; message: string; data?: T }
  | { success: false; error: string };

export async function switchDemoUserAction(
  userId: string
): Promise<ActionResult<{ userId: string; name: string; roleName: string }>> {
  const parsed = switchUserSchema.safeParse({ userId });
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ.",
    };
  }

  const targetUser = await getUserWithContextById(parsed.data.userId);
  if (!targetUser) {
    return {
      success: false,
      error: "Không tìm thấy nhân sự hoặc tài khoản đã ngừng hoạt động.",
    };
  }

  const cookieStore = await cookies();
  cookieStore.set(DEMO_USER_COOKIE, targetUser.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 ngày
  });

  revalidatePath("/", "layout");

  return {
    success: true,
    message: `Đã chuyển sang vai trò: ${targetUser.name} (${targetUser.role.name})`,
    data: {
      userId: targetUser.id,
      name: targetUser.name,
      roleName: targetUser.role.name,
    },
  };
}
