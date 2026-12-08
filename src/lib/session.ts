import { cache } from "react";
import { cookies } from "next/headers";
import {
  getDefaultDemoUser,
  getUserWithContextById,
} from "@/features/organization/server/queries";
import type { UserWithOrgContext } from "@/features/organization/types";

export const DEMO_USER_COOKIE = "qtc_demo_user_id";

/**
 * Lấy thông tin nhân sự hiện đang thao tác (qua Cookie phiên Demo).
 * Được bọc React.cache() để layout và các page con dùng chung 1 lần query DB duy nhất mỗi request.
 */
export const getCurrentUser = cache(
  async (): Promise<UserWithOrgContext | null> => {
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
);

export async function requireCurrentUser(): Promise<UserWithOrgContext> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error(
      "Chưa tìm thấy dữ liệu nhân sự trong hệ thống. Vui lòng chạy `pnpm db:seed` trước."
    );
  }
  return user;
}
