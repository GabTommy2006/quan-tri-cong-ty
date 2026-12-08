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
