import { db } from "@/lib/db";
import type { UserWithOrgContext } from "../types";

export async function getUserWithContextById(
  userId: string
): Promise<UserWithOrgContext | null> {
  return db.user.findFirst({
    where: {
      id: userId,
      isActive: true,
    },
    include: {
      role: true,
      department: true,
    },
  });
}

export async function getAllActiveUsers(): Promise<UserWithOrgContext[]> {
  return db.user.findMany({
    where: {
      isActive: true,
    },
    include: {
      role: true,
      department: true,
    },
    orderBy: [
      { department: { code: "desc" } },
      { role: { level: "asc" } },
      { employeeCode: "asc" },
    ],
  });
}

/**
 * Dữ liệu tổng hợp cho màn hình quản trị Tổ chức & Nhân sự (/admin/organization).
 * Chỉ select đúng các cột cần thiết, tuyệt đối không lấy passwordHash.
 */
export async function getOrganizationAdminData() {
  const [users, departments, roles] = await Promise.all([
    db.user.findMany({
      select: {
        id: true,
        employeeCode: true,
        name: true,
        email: true,
        isActive: true,
        departmentId: true,
        roleId: true,
        department: {
          select: { id: true, code: true, name: true },
        },
        role: {
          select: { id: true, code: true, name: true, level: true },
        },
      },
      orderBy: [
        { isActive: "desc" },
        { role: { level: "desc" } },
        { employeeCode: "asc" },
      ],
    }),
    db.department.findMany({
      select: {
        id: true,
        code: true,
        name: true,
        parentId: true,
        parent: {
          select: { id: true, code: true, name: true },
        },
        _count: {
          select: { users: true },
        },
      },
      orderBy: { code: "asc" },
    }),
    db.role.findMany({
      select: {
        id: true,
        code: true,
        name: true,
        level: true,
        description: true,
        _count: {
          select: { users: true },
        },
      },
      orderBy: { level: "asc" },
    }),
  ]);

  return { users, departments, roles };
}

export type OrganizationAdminData = Awaited<
  ReturnType<typeof getOrganizationAdminData>
>;
