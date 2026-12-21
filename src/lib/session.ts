import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getUserWithContextById } from "@/features/organization/server/queries";
import {
  ROLE_CODES,
  type UserWithOrgContext,
} from "@/features/organization/types";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth-token";

/**
 * Lấy thông tin nhân sự đang đăng nhập từ Signed Session Cookie.
 * Được bọc React.cache() để layout và các page con dùng chung 1 lần query DB duy nhất mỗi request.
 */
export const getCurrentUser = cache(
  async (): Promise<UserWithOrgContext | null> => {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const payload = await verifySessionToken(rawToken);

    if (!payload) {
      return null;
    }

    return getUserWithContextById(payload.userId);
  }
);

/**
 * Bắt buộc đã đăng nhập. Nếu chưa có phiên hợp lệ sẽ tự động chuyển hướng sang /login.
 */
export async function requireCurrentUser(): Promise<UserWithOrgContext> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

/**
 * Kiểm tra xem chức vụ của nhân sự có thẩm quyền phê duyệt đơn (TN, TP, PGĐ, GĐ) hay không.
 */
export function canUserApproveRequests(
  user: Pick<UserWithOrgContext, "role">
): boolean {
  return user.role.code !== ROLE_CODES.EMPLOYEE && user.role.level > 1;
}

/**
 * Kiểm tra quyền xem trang Giám sát toàn công ty (chỉ dành cho Ban Giám đốc: PGĐ & GĐ).
 */
export function canUserMonitorCompany(
  user: Pick<UserWithOrgContext, "role">
): boolean {
  return (
    user.role.code === ROLE_CODES.VICE_DIRECTOR ||
    user.role.code === ROLE_CODES.DIRECTOR
  );
}

/**
 * Kiểm tra quyền quản trị Tổ chức, Nhân sự & Quy trình động (dành cho Ban Giám đốc: PGĐ & GĐ).
 */
export function canUserManageOrganization(
  user: Pick<UserWithOrgContext, "role">
): boolean {
  return canUserMonitorCompany(user);
}
