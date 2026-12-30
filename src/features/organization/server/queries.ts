import { db } from "@/lib/db";
import {
  SAFE_USER_WITH_ORG_SELECT,
  type UserWithOrgContext,
} from "../types";

export async function getUserWithContextById(
  userId: string
): Promise<UserWithOrgContext | null> {
  return db.user.findFirst({
    where: {
      id: userId,
      isActive: true,
    },
    select: SAFE_USER_WITH_ORG_SELECT,
  });
}

export async function getAllActiveUsers(): Promise<UserWithOrgContext[]> {
  return db.user.findMany({
    where: {
      isActive: true,
    },
    select: SAFE_USER_WITH_ORG_SELECT,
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
        phone: true,
        gender: true,
        dateOfBirth: true,
        placeOfBirth: true,
        hometown: true,
        residenceAddress: true,
        avatarUrl: true,
        annualLeaveQuota: true,
        isActive: true,
        departmentId: true,
        roleId: true,
        department: {
          select: { id: true, code: true, name: true },
        },
        role: {
          select: { id: true, code: true, name: true, level: true },
        },
        leaveRequests: {
          where: { status: "APPROVED" },
          select: {
            id: true,
            leaveType: true,
            startDate: true,
            endDate: true,
            totalDays: true,
          },
          orderBy: { startDate: "desc" },
          take: 10,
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
