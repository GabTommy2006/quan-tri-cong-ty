"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { canUserManageOrganization, requireCurrentUser } from "@/lib/session";
import { getUserPreferences } from "@/lib/preferences";
import type { ActionResult } from "@/lib/action-result";
import { ROLE_CODES } from "./types";
import {
  createDepartmentSchema,
  createRoleSchema,
  createUserSchema,
  toggleUserActiveSchema,
  updateDepartmentSchema,
  updateRoleSchema,
  updateUserAssignmentSchema,
} from "./schemas";

function revalidateOrgPaths() {
  revalidatePath("/", "layout");
  revalidatePath("/admin/organization");
  revalidatePath("/approvals");
  revalidatePath("/monitor");
  revalidatePath("/requests");
}

async function assertAdminContext() {
  const [actor, { lang }] = await Promise.all([
    requireCurrentUser(),
    getUserPreferences(),
  ]);
  const isEn = lang === "en";

  if (!canUserManageOrganization(actor)) {
    return {
      ok: false as const,
      isEn,
      error: isEn
        ? "Only Directors and Vice Directors can manage organization settings."
        : "Chỉ Ban Giám đốc (PGĐ, GĐ) mới có quyền quản trị tổ chức và nhân sự.",
    };
  }

  return { ok: true as const, actor, isEn };
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

// ==========================================
// 1. PHÒNG BAN (DEPARTMENTS)
// ==========================================

export async function createDepartmentAction(input: {
  code: string;
  name: string;
  parentId?: string | null;
}): Promise<ActionResult> {
  const auth = await assertAdminContext();
  if (!auth.ok) return { success: false, error: auth.error };

  const parsed = createDepartmentSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: auth.isEn
        ? "Please enter a valid department code (2–20 uppercase letters/numbers) and name."
        : (parsed.error.issues[0]?.message ?? "Thông tin phòng ban chưa hợp lệ."),
    };
  }

  const parentId = parsed.data.parentId ? parsed.data.parentId : null;

  try {
    if (parentId) {
      const parentExists = await db.department.findUnique({
        where: { id: parentId },
        select: { id: true },
      });
      if (!parentExists) {
        return {
          success: false,
          error: auth.isEn
            ? "Selected parent department does not exist."
            : "Phòng ban cha không tồn tại.",
        };
      }
    }

    await db.department.create({
      data: {
        code: parsed.data.code,
        name: parsed.data.name,
        parentId,
      },
    });

    revalidateOrgPaths();
    return {
      success: true,
      message: auth.isEn
        ? `Department "${parsed.data.name}" created.`
        : `Đã tạo phòng ban "${parsed.data.name}" (${parsed.data.code}).`,
    };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return {
        success: false,
        error: auth.isEn
          ? `Department code "${parsed.data.code}" already exists.`
          : `Mã phòng ban "${parsed.data.code}" đã tồn tại.`,
      };
    }
    console.error("Lỗi tạo phòng ban:", error);
    return {
      success: false,
      error: auth.isEn
        ? "Failed to create department."
        : "Không thể tạo phòng ban lúc này.",
    };
  }
}

export async function updateDepartmentAction(input: {
  id: string;
  name: string;
  parentId?: string | null;
}): Promise<ActionResult> {
  const auth = await assertAdminContext();
  if (!auth.ok) return { success: false, error: auth.error };

  const parsed = updateDepartmentSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: auth.isEn
        ? "Please enter a valid department name."
        : (parsed.error.issues[0]?.message ?? "Tên phòng ban chưa hợp lệ."),
    };
  }

  const parentId = parsed.data.parentId ? parsed.data.parentId : null;
  if (parentId === parsed.data.id) {
    return {
      success: false,
      error: auth.isEn
        ? "A department cannot be its own parent."
        : "Phòng ban không thể trực thuộc chính nó.",
    };
  }

  try {
    // Chặn vòng lặp trong cây phòng ban (parent không được là con/cháu của chính phòng đang sửa)
    if (parentId) {
      let cursorId: string | null = parentId;
      const visited = new Set<string>([parsed.data.id]);
      while (cursorId) {
        if (visited.has(cursorId)) {
          return {
            success: false,
            error: auth.isEn
              ? "Invalid hierarchy: circular parent department detected."
              : "Cấu trúc phòng ban không hợp lệ (bị vòng lặp cha – con).",
          };
        }
        visited.add(cursorId);
        const ancestor: { parentId: string | null } | null =
          await db.department.findUnique({
            where: { id: cursorId },
            select: { parentId: true },
          });
        if (!ancestor) {
          return {
            success: false,
            error: auth.isEn
              ? "Selected parent department does not exist."
              : "Phòng ban cha không tồn tại.",
          };
        }
        cursorId = ancestor.parentId;
      }
    }

    await db.department.update({
      where: { id: parsed.data.id },
      data: {
        name: parsed.data.name,
        parentId,
      },
    });

    revalidateOrgPaths();
    return {
      success: true,
      message: auth.isEn
        ? `Department "${parsed.data.name}" updated.`
        : `Đã cập nhật phòng ban "${parsed.data.name}".`,
    };
  } catch (error) {
    console.error("Lỗi cập nhật phòng ban:", error);
    return {
      success: false,
      error: auth.isEn
        ? "Failed to update department."
        : "Không thể cập nhật phòng ban lúc này.",
    };
  }
}

// ==========================================
// 2. CHỨC VỤ (ROLES)
// ==========================================

export async function createRoleAction(input: {
  code: string;
  name: string;
  level: number;
  description?: string | null;
}): Promise<ActionResult> {
  const auth = await assertAdminContext();
  if (!auth.ok) return { success: false, error: auth.error };

  const parsed = createRoleSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: auth.isEn
        ? "Please enter a valid role code, name, and hierarchy level (1–99)."
        : (parsed.error.issues[0]?.message ?? "Thông tin chức vụ chưa hợp lệ."),
    };
  }

  try {
    await db.role.create({
      data: {
        code: parsed.data.code,
        name: parsed.data.name,
        level: parsed.data.level,
        description: parsed.data.description || null,
      },
    });

    revalidateOrgPaths();
    return {
      success: true,
      message: auth.isEn
        ? `Role "${parsed.data.name}" (${parsed.data.code}) created.`
        : `Đã tạo chức vụ "${parsed.data.name}" (${parsed.data.code}).`,
    };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return {
        success: false,
        error: auth.isEn
          ? `Role code "${parsed.data.code}" already exists.`
          : `Mã chức vụ "${parsed.data.code}" đã tồn tại.`,
      };
    }
    console.error("Lỗi tạo chức vụ:", error);
    return {
      success: false,
      error: auth.isEn
        ? "Failed to create role."
        : "Không thể tạo chức vụ lúc này.",
    };
  }
}

export async function updateRoleAction(input: {
  id: string;
  name: string;
  level: number;
  description?: string | null;
}): Promise<ActionResult> {
  const auth = await assertAdminContext();
  if (!auth.ok) return { success: false, error: auth.error };

  const parsed = updateRoleSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: auth.isEn
        ? "Please enter a valid role name and level (1–99)."
        : (parsed.error.issues[0]?.message ?? "Thông tin chức vụ chưa hợp lệ."),
    };
  }

  try {
    await db.role.update({
      where: { id: parsed.data.id },
      data: {
        name: parsed.data.name,
        level: parsed.data.level,
        description: parsed.data.description || null,
      },
    });

    revalidateOrgPaths();
    return {
      success: true,
      message: auth.isEn
        ? `Role "${parsed.data.name}" updated.`
        : `Đã cập nhật chức vụ "${parsed.data.name}".`,
    };
  } catch (error) {
    console.error("Lỗi cập nhật chức vụ:", error);
    return {
      success: false,
      error: auth.isEn
        ? "Failed to update role."
        : "Không thể cập nhật chức vụ lúc này.",
    };
  }
}

// ==========================================
// 3. NHÂN SỰ (USERS — TÁI CẤU TRÚC)
// ==========================================

export async function createUserAction(input: {
  employeeCode: string;
  name: string;
  email: string;
  password: string;
  departmentId: string;
  roleId: string;
}): Promise<ActionResult> {
  const auth = await assertAdminContext();
  if (!auth.ok) return { success: false, error: auth.error };

  const parsed = createUserSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: auth.isEn
        ? "Please fill in valid employee details (password min 6 characters)."
        : (parsed.error.issues[0]?.message ?? "Thông tin nhân sự chưa hợp lệ."),
    };
  }

  try {
    const [dept, role] = await Promise.all([
      db.department.findUnique({
        where: { id: parsed.data.departmentId },
        select: { id: true },
      }),
      db.role.findUnique({
        where: { id: parsed.data.roleId },
        select: { id: true },
      }),
    ]);

    if (!dept || !role) {
      return {
        success: false,
        error: auth.isEn
          ? "Selected department or role does not exist."
          : "Phòng ban hoặc chức vụ đã chọn không tồn tại.",
      };
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);

    await db.user.create({
      data: {
        employeeCode: parsed.data.employeeCode,
        name: parsed.data.name,
        email: parsed.data.email,
        passwordHash,
        departmentId: parsed.data.departmentId,
        roleId: parsed.data.roleId,
        isActive: true,
      },
    });

    revalidateOrgPaths();
    return {
      success: true,
      message: auth.isEn
        ? `Account created for "${parsed.data.name}".`
        : `Đã tạo tài khoản cho nhân sự "${parsed.data.name}".`,
    };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return {
        success: false,
        error: auth.isEn
          ? "Employee ID or email already exists."
          : "Mã nhân viên hoặc email này đã tồn tại trong hệ thống.",
      };
    }
    console.error("Lỗi tạo nhân sự:", error);
    return {
      success: false,
      error: auth.isEn
        ? "Failed to create employee account."
        : "Không thể tạo tài khoản nhân sự lúc này.",
    };
  }
}

export async function updateUserAssignmentAction(input: {
  userId: string;
  name: string;
  departmentId: string;
  roleId: string;
}): Promise<ActionResult> {
  const auth = await assertAdminContext();
  if (!auth.ok) return { success: false, error: auth.error };

  const parsed = updateUserAssignmentSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: auth.isEn
        ? "Please provide valid name, department, and role."
        : (parsed.error.issues[0]?.message ?? "Thông tin cập nhật chưa hợp lệ."),
    };
  }

  try {
    const [dept, targetRole] = await Promise.all([
      db.department.findUnique({
        where: { id: parsed.data.departmentId },
        select: { id: true },
      }),
      db.role.findUnique({
        where: { id: parsed.data.roleId },
        select: { id: true, code: true },
      }),
    ]);

    if (!dept || !targetRole) {
      return {
        success: false,
        error: auth.isEn
          ? "Selected department or role does not exist."
          : "Phòng ban hoặc chức vụ không tồn tại.",
      };
    }

    // Chặn admin tự hạ chức vụ của chính mình khỏi quyền quản trị để tránh tự khóa
    if (
      parsed.data.userId === auth.actor.id &&
      targetRole.code !== ROLE_CODES.ADMIN &&
      targetRole.code !== ROLE_CODES.DIRECTOR &&
      targetRole.code !== ROLE_CODES.VICE_DIRECTOR
    ) {
      return {
        success: false,
        error: auth.isEn
          ? "You cannot remove your own Admin/Director management role."
          : "Bạn không thể tự chuyển chức vụ của chính mình ra khỏi nhóm quyền Quản trị / Ban Giám đốc.",
      };
    }

    await db.user.update({
      where: { id: parsed.data.userId },
      data: {
        name: parsed.data.name,
        departmentId: parsed.data.departmentId,
        roleId: parsed.data.roleId,
      },
    });

    revalidateOrgPaths();
    return {
      success: true,
      message: auth.isEn
        ? `Updated assignment for "${parsed.data.name}".`
        : `Đã cập nhật cơ cấu cho "${parsed.data.name}".`,
    };
  } catch (error) {
    console.error("Lỗi cập nhật nhân sự:", error);
    return {
      success: false,
      error: auth.isEn
        ? "Failed to update employee assignment."
        : "Không thể cập nhật thông tin nhân sự lúc này.",
    };
  }
}

export async function toggleUserActiveAction(input: {
  userId: string;
  isActive: boolean;
}): Promise<ActionResult> {
  const auth = await assertAdminContext();
  if (!auth.ok) return { success: false, error: auth.error };

  const parsed = toggleUserActiveSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: auth.isEn ? "Invalid request." : "Yêu cầu không hợp lệ.",
    };
  }

  if (parsed.data.userId === auth.actor.id && !parsed.data.isActive) {
    return {
      success: false,
      error: auth.isEn
        ? "You cannot lock your own account."
        : "Bạn không thể tự khóa tài khoản của chính mình.",
    };
  }

  try {
    const updated = await db.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: parsed.data.userId },
        data: { isActive: parsed.data.isActive },
        select: { id: true, name: true, isActive: true },
      });

      if (parsed.data.isActive) {
        await tx.loginAttempt.deleteMany({
          where: { userId: parsed.data.userId },
        });
      }

      return user;
    });

    revalidateOrgPaths();
    return {
      success: true,
      message: auth.isEn
        ? updated.isActive
          ? `Unlocked account "${updated.name}".`
          : `Locked account "${updated.name}".`
        : updated.isActive
          ? `Đã mở khóa tài khoản "${updated.name}".`
          : `Đã khóa tài khoản "${updated.name}".`,
    };
  } catch (error) {
    console.error("Lỗi khóa/mở tài khoản:", error);
    return {
      success: false,
      error: auth.isEn
        ? "Failed to update account status."
        : "Không thể thay đổi trạng thái tài khoản lúc này.",
    };
  }
}
