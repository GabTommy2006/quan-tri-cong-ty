import { cookies } from "next/headers";
import {
  getDefaultDemoUser,
  getUserWithContextById,
} from "@/features/organization/server/queries";
import type { UserWithOrgContext } from "@/features/organization/types";

export const DEMO_USER_COOKIE = "qtc_demo_user_id";

/**
 * Lấy thông tin nhân sự hiện đang thao tác (qua Cookie phiên Demo).
 * Nếu chưa chọn vai trò nào, tự động mặc định về Nhân viên mẫu đầu tiên (NV001).
 */
export async function getCurrentUser(): Promise<UserWithOrgContext | null> {
  const cookieStore = await cookies();
  const selectedUserId = cookieStore.get(DEMO_USER_COOKIE)?.value;

  if (selectedUserId) {
    const user = await getUserWithContextById(selectedUserId);
    if (user) {
      return user;
    }
  }

  return getDefaultDemoUser();
}

export async function requireCurrentUser(): Promise<UserWithOrgContext> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error(
      "Chưa tìm thấy dữ liệu nhân sự trong hệ thống. Vui lòng chạy `pnpm db:seed` trước."
    );
  }
  return user;
}
