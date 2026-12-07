import { db } from "@/lib/db";
import { ROLE_CODES, type UserWithOrgContext } from "../types";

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

export async function getDefaultDemoUser(): Promise<UserWithOrgContext | null> {
  // Ưu tiên tài khoản Nhân viên mẫu (NV001 - Nguyễn Văn An) để bắt đầu luồng nộp đơn
  const defaultEmployee = await db.user.findFirst({
    where: {
      isActive: true,
      role: {
        code: ROLE_CODES.EMPLOYEE,
      },
    },
    include: {
      role: true,
      department: true,
    },
    orderBy: {
      employeeCode: "asc",
    },
  });

  if (defaultEmployee) {
    return defaultEmployee;
  }

  return db.user.findFirst({
    where: { isActive: true },
    include: {
      role: true,
      department: true,
    },
    orderBy: {
      createdAt: "asc",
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
