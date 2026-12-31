"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import {
  AdminChangeType,
  ApprovalStepStatus,
  ApproverScope,
  Prisma,
  RequestStatus,
} from "@prisma/client";
import { db } from "@/lib/db";
import { notifySystemAdminsSafe } from "@/features/notifications/server/service";
import {
  canUserManageOrganization,
  isSystemAdmin,
  requireCurrentUser,
} from "@/lib/session";
import { getUserPreferences } from "@/lib/preferences";
import type { ActionResult } from "@/lib/action-result";
import {
  BOD_DEPARTMENT_CODE,
  LOCKED_ROLE_CODES,
  ROLE_CODES,
  SYSTEM_ROLE_CODES,
  TOP_PRIVILEGED_ROLE_CODES,
} from "./types";
import {
  createDepartmentSchema,
  createRoleSchema,
  createUserSchema,
  resetUserPasswordSchema,
  toggleUserActiveSchema,
  updateDepartmentSchema,
  updateRoleSchema,
  updateUserAssignmentSchema,
} from "./schemas";

function revalidateOrgPaths() {
  revalidatePath("/", "layout");
  revalidatePath("/admin/approvals");
  revalidatePath("/admin/organization");
  revalidatePath("/approvals");
  revalidatePath("/monitor");
  revalidatePath("/requests");
}

async function submitAdminChangeRequest(params: {
  requesterId: string;
  changeType: AdminChangeType;
  summary: string;
  payload: Prisma.InputJsonValue;
  isEn: boolean;
}): Promise<ActionResult> {
  await db.adminChangeRequest.create({
    data: {
      requesterId: params.requesterId,
      changeType: params.changeType,
      summary: params.summary,
      payload: params.payload,
    },
  });

  const requester = await db.user.findUnique({
    where: { id: params.requesterId },
    select: { name: true },
  });
  await notifySystemAdminsSafe({
    requesterName: requester?.name ?? "Quản lý",
    summary: params.summary,
  });

  revalidateOrgPaths();
  return {
    success: true,
    message: params.isEn
      ? "Change request submitted. Waiting for System Admin approval."
      : "Đã gửi đề xuất thay đổi. Vui lòng chờ Quản trị hệ thống (ADMIN) phê duyệt.",
  };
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
        ? "Only System Admins and Board of Directors can manage organization settings."
        : "Chỉ Quản trị hệ thống hoặc Ban Giám đốc (PGĐ, GĐ) mới có quyền quản trị tổ chức và nhân sự.",
    };
  }

  return { ok: true as const, actor, isEn };
}

function isTopPrivilegedRole(roleCode: string): boolean {
  return TOP_PRIVILEGED_ROLE_CODES.has(roleCode);
}

/**
 * Kiểm tra xem việc khóa hoặc chuyển chức vụ của `userId` có khiến một đơn đang PENDING
 * bị kẹt ở bước phê duyệt cuối cùng do không còn ai khác giữ chức vụ đó hay không.
 */
async function countStrandedPendingFinalRequests(user: {
  id: string;
  roleId: string;
  departmentId: string;
}): Promise<number> {
  const pendingRequests = await db.leaveRequest.findMany({
    where: {
      status: RequestStatus.PENDING,
      approvalSteps: {
        some: {
          approverRoleId: user.roleId,
          status: {
            in: [ApprovalStepStatus.CURRENT, ApprovalStepStatus.WAITING],
          },
        },
      },
    },
    select: {
      id: true,
      approvalSteps: {
        orderBy: { stepOrder: "desc" },
        take: 1,
        select: {
          approverRoleId: true,
          scope: true,
          targetDepartmentId: true,
          status: true,
        },
      },
    },
  });

  let stranded = 0;

  for (const req of pendingRequests) {
    const finalStep = req.approvalSteps[0];
    if (
      !finalStep ||
      finalStep.approverRoleId !== user.roleId ||
      (finalStep.status !== ApprovalStepStatus.CURRENT &&
        finalStep.status !== ApprovalStepStatus.WAITING)
    ) {
      continue;
    }

    if (
      finalStep.scope === ApproverScope.SAME_DEPARTMENT &&
      finalStep.targetDepartmentId !== user.departmentId
    ) {
      continue;
    }

    const otherApproversCount = await db.user.count({
      where: {
        id: { not: user.id },
        isActive: true,
        roleId: finalStep.approverRoleId,
        ...(finalStep.scope === ApproverScope.SAME_DEPARTMENT &&
        finalStep.targetDepartmentId
          ? { departmentId: finalStep.targetDepartmentId }
          : {}),
      },
    });

    if (otherApproversCount === 0) {
      stranded++;
    }
  }

  return stranded;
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

    if (!isSystemAdmin(auth.actor)) {
      return submitAdminChangeRequest({
        requesterId: auth.actor.id,
        changeType: AdminChangeType.CREATE_DEPARTMENT,
        summary: `Tạo phòng ban mới: ${parsed.data.name} (${parsed.data.code})`,
        payload: {
          code: parsed.data.code,
          name: parsed.data.name,
          parentId,
        },
        isEn: auth.isEn,
      });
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
    const existingDept = await db.department.findUnique({
      where: { id: parsed.data.id },
      select: { id: true, code: true },
    });
    if (!existingDept) {
      return {
        success: false,
        error: auth.isEn
          ? "Department not found."
          : "Không tìm thấy phòng ban cần cập nhật.",
      };
    }

    if (
      existingDept.code === BOD_DEPARTMENT_CODE &&
      !isSystemAdmin(auth.actor)
    ) {
      return {
        success: false,
        error: auth.isEn
          ? "Only System Admin can modify the Board of Directors department (BOD)."
          : "Chỉ duy nhất Quản trị hệ thống (ADMIN) mới có quyền chỉnh sửa phòng Ban Giám đốc (BOD).",
      };
    }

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

    if (!isSystemAdmin(auth.actor)) {
      return submitAdminChangeRequest({
        requesterId: auth.actor.id,
        changeType: AdminChangeType.UPDATE_DEPARTMENT,
        summary: `Cập nhật phòng ban: ${parsed.data.name}`,
        payload: {
          id: parsed.data.id,
          name: parsed.data.name,
          parentId,
        },
        isEn: auth.isEn,
      });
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
    if (!isSystemAdmin(auth.actor)) {
      return submitAdminChangeRequest({
        requesterId: auth.actor.id,
        changeType: AdminChangeType.CREATE_ROLE,
        summary: `Tạo chức vụ mới: ${parsed.data.name} (${parsed.data.code} · L${parsed.data.level})`,
        payload: {
          code: parsed.data.code,
          name: parsed.data.name,
          level: parsed.data.level,
          description: parsed.data.description || null,
        },
        isEn: auth.isEn,
      });
    }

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
    const existingRole = await db.role.findUnique({
      where: { id: parsed.data.id },
      select: { id: true, code: true, level: true },
    });

    if (!existingRole) {
      return {
        success: false,
        error: auth.isEn
          ? "Role not found."
          : "Không tìm thấy chức vụ cần cập nhật.",
      };
    }

    if (existingRole.code === ROLE_CODES.ADMIN) {
      return {
        success: false,
        error: auth.isEn
          ? "The System Admin role is permanently locked and cannot be modified."
          : "Chức vụ Quản trị hệ thống (ADMIN) được khóa cố định, không thể sửa đổi.",
      };
    }

    if (
      LOCKED_ROLE_CODES.has(existingRole.code) &&
      !isSystemAdmin(auth.actor)
    ) {
      return {
        success: false,
        error: auth.isEn
          ? "Only System Admin can modify Board of Directors roles (PGD, GD)."
          : "Chỉ duy nhất Quản trị hệ thống (ADMIN) mới có quyền chỉnh sửa chức vụ Ban Giám đốc (PGĐ, GĐ).",
      };
    }

    const isSystemRole = SYSTEM_ROLE_CODES.has(existingRole.code);
    if (!isSystemRole && parsed.data.level < 1) {
      return {
        success: false,
        error: auth.isEn
          ? "Custom role level must be at least 1."
          : "Cấp bậc chức vụ tùy chỉnh tối thiểu là 1.",
      };
    }

    const effectiveLevel = isSystemRole ? existingRole.level : parsed.data.level;

    if (!isSystemAdmin(auth.actor)) {
      return submitAdminChangeRequest({
        requesterId: auth.actor.id,
        changeType: AdminChangeType.UPDATE_ROLE,
        summary: `Cập nhật chức vụ ${existingRole.code}: ${parsed.data.name} (L${effectiveLevel})`,
        payload: {
          id: parsed.data.id,
          name: parsed.data.name,
          level: effectiveLevel,
          description: parsed.data.description || null,
        },
        isEn: auth.isEn,
      });
    }

    await db.role.update({
      where: { id: parsed.data.id },
      data: {
        name: parsed.data.name,
        // Khóa cố định level của các chức vụ hệ thống để không làm lệch logic duyệt & vượt quyền
        level: effectiveLevel,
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
  phone?: string | null;
  gender?: string | null;
  dateOfBirth?: string | null;
  placeOfBirth?: string | null;
  hometown?: string | null;
  residenceAddress?: string | null;
  annualLeaveQuota?: number;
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
        select: { id: true, code: true },
      }),
      db.role.findUnique({
        where: { id: parsed.data.roleId },
        select: { id: true, code: true },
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

    if (
      !isSystemAdmin(auth.actor) &&
      (isTopPrivilegedRole(role.code) || dept.code === BOD_DEPARTMENT_CODE)
    ) {
      return {
        success: false,
        error: auth.isEn
          ? "Only System Admin can assign Board of Directors department (BOD) or Admin/PGD/GD roles."
          : "Chỉ duy nhất Quản trị hệ thống (ADMIN) mới có quyền gán phòng Ban Giám đốc (BOD) hoặc chức vụ Admin / PGĐ / GĐ.",
      };
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const phone = parsed.data.phone || null;
    const gender = parsed.data.gender || null;
    const dobIso = parsed.data.dateOfBirth || null;
    const dobDate = dobIso ? new Date(`${dobIso}T00:00:00.000Z`) : null;
    const placeOfBirth = parsed.data.placeOfBirth || null;
    const hometown = parsed.data.hometown || null;
    const residenceAddress = parsed.data.residenceAddress || null;
    const annualLeaveQuota =
      parsed.data.annualLeaveQuota !== undefined
        ? parsed.data.annualLeaveQuota
        : 12;

    if (!isSystemAdmin(auth.actor)) {
      return submitAdminChangeRequest({
        requesterId: auth.actor.id,
        changeType: AdminChangeType.CREATE_USER,
        summary: `Tạo nhân sự mới: ${parsed.data.name} (${parsed.data.employeeCode} · ${role.code})`,
        payload: {
          employeeCode: parsed.data.employeeCode,
          name: parsed.data.name,
          email: parsed.data.email,
          passwordHash,
          departmentId: parsed.data.departmentId,
          roleId: parsed.data.roleId,
          phone,
          gender,
          dateOfBirth: dobIso,
          placeOfBirth,
          hometown,
          residenceAddress,
          annualLeaveQuota,
        },
        isEn: auth.isEn,
      });
    }

    await db.user.create({
      data: {
        employeeCode: parsed.data.employeeCode,
        name: parsed.data.name,
        email: parsed.data.email,
        passwordHash,
        departmentId: parsed.data.departmentId,
        roleId: parsed.data.roleId,
        phone,
        gender,
        dateOfBirth: dobDate,
        placeOfBirth,
        hometown,
        residenceAddress,
        annualLeaveQuota,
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
  phone?: string | null;
  gender?: string | null;
  dateOfBirth?: string | null;
  placeOfBirth?: string | null;
  hometown?: string | null;
  residenceAddress?: string | null;
  annualLeaveQuota?: number;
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
    const [existingUser, dept, targetRole] = await Promise.all([
      db.user.findUnique({
        where: { id: parsed.data.userId },
        select: {
          id: true,
          isActive: true,
          roleId: true,
          departmentId: true,
          role: { select: { code: true } },
        },
      }),
      db.department.findUnique({
        where: { id: parsed.data.departmentId },
        select: { id: true, code: true },
      }),
      db.role.findUnique({
        where: { id: parsed.data.roleId },
        select: { id: true, code: true },
      }),
    ]);

    if (!existingUser || !dept || !targetRole) {
      return {
        success: false,
        error: auth.isEn
          ? "Selected user, department, or role does not exist."
          : "Nhân sự, phòng ban hoặc chức vụ không tồn tại.",
      };
    }

    if (
      existingUser.role.code === ROLE_CODES.ADMIN &&
      existingUser.roleId !== parsed.data.roleId
    ) {
      return {
        success: false,
        error: auth.isEn
          ? "The System Admin account role is locked and cannot be changed."
          : "Chức vụ của tài khoản Quản trị hệ thống (ADMIN) được khóa cố định, không thể thay đổi.",
      };
    }

    if (
      !isSystemAdmin(auth.actor) &&
      (isTopPrivilegedRole(existingUser.role.code) ||
        isTopPrivilegedRole(targetRole.code) ||
        dept.code === BOD_DEPARTMENT_CODE)
    ) {
      return {
        success: false,
        error: auth.isEn
          ? "Only System Admin can modify Admin/BOD accounts or move users into the BOD department."
          : "Chỉ duy nhất Quản trị hệ thống (ADMIN) mới có quyền chỉnh sửa tài khoản Admin / Ban Giám đốc hoặc chuyển nhân sự sang phòng Ban Giám đốc (BOD).",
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

    if (
      existingUser.isActive &&
      (existingUser.roleId !== parsed.data.roleId ||
        existingUser.departmentId !== parsed.data.departmentId)
    ) {
      const strandedCount = await countStrandedPendingFinalRequests(existingUser);
      if (strandedCount > 0) {
        return {
          success: false,
          error: auth.isEn
            ? `Cannot reassign this user because they are the sole final approver for ${strandedCount} pending request(s).`
            : `Không thể đổi chức vụ/phòng ban vì nhân sự này đang là người duyệt chốt cuối duy nhất của ${strandedCount} đơn đang chờ duyệt.`,
        };
      }
    }

    const phone = parsed.data.phone || null;
    const gender = parsed.data.gender || null;
    const dobIso = parsed.data.dateOfBirth || null;
    const dobDate = dobIso ? new Date(`${dobIso}T00:00:00.000Z`) : null;
    const placeOfBirth = parsed.data.placeOfBirth || null;
    const hometown = parsed.data.hometown || null;
    const residenceAddress = parsed.data.residenceAddress || null;
    const annualLeaveQuota = parsed.data.annualLeaveQuota;

    if (!isSystemAdmin(auth.actor)) {
      return submitAdminChangeRequest({
        requesterId: auth.actor.id,
        changeType: AdminChangeType.UPDATE_USER_ASSIGNMENT,
        summary: `Cập nhật hồ sơ nhân sự: ${parsed.data.name} (${targetRole.code})`,
        payload: {
          userId: parsed.data.userId,
          name: parsed.data.name,
          departmentId: parsed.data.departmentId,
          roleId: parsed.data.roleId,
          phone,
          gender,
          dateOfBirth: dobIso,
          placeOfBirth,
          hometown,
          residenceAddress,
          ...(annualLeaveQuota !== undefined ? { annualLeaveQuota } : {}),
        },
        isEn: auth.isEn,
      });
    }

    await db.user.update({
      where: { id: parsed.data.userId },
      data: {
        name: parsed.data.name,
        departmentId: parsed.data.departmentId,
        roleId: parsed.data.roleId,
        phone,
        gender,
        dateOfBirth: dobDate,
        placeOfBirth,
        hometown,
        residenceAddress,
        ...(annualLeaveQuota !== undefined ? { annualLeaveQuota } : {}),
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
    const existingUser = await db.user.findUnique({
      where: { id: parsed.data.userId },
      select: {
        id: true,
        isActive: true,
        roleId: true,
        departmentId: true,
        role: { select: { code: true } },
      },
    });

    if (!existingUser) {
      return {
        success: false,
        error: auth.isEn ? "User not found." : "Không tìm thấy tài khoản nhân sự.",
      };
    }

    if (existingUser.role.code === ROLE_CODES.ADMIN && !parsed.data.isActive) {
      return {
        success: false,
        error: auth.isEn
          ? "The System Admin account cannot be locked."
          : "Không thể khóa tài khoản Quản trị hệ thống (ADMIN).",
      };
    }

    if (
      !isSystemAdmin(auth.actor) &&
      isTopPrivilegedRole(existingUser.role.code)
    ) {
      return {
        success: false,
        error: auth.isEn
          ? "Only System Admin can lock or unlock Board of Directors accounts."
          : "Chỉ duy nhất Quản trị hệ thống (ADMIN) mới có quyền khóa/mở khóa tài khoản Ban Giám đốc (PGĐ, GĐ).",
      };
    }

    if (!parsed.data.isActive && existingUser.isActive) {
      const strandedCount = await countStrandedPendingFinalRequests(existingUser);
      if (strandedCount > 0) {
        return {
          success: false,
          error: auth.isEn
            ? `Cannot lock this account because they are the sole final approver for ${strandedCount} pending request(s).`
            : `Không thể khóa tài khoản vì nhân sự này đang là người duyệt chốt cuối duy nhất của ${strandedCount} đơn đang chờ duyệt.`,
        };
      }
    }

    if (!isSystemAdmin(auth.actor)) {
      const targetNameRecord = await db.user.findUnique({
        where: { id: parsed.data.userId },
        select: { name: true, employeeCode: true },
      });
      const label = targetNameRecord
        ? `${targetNameRecord.name} (${targetNameRecord.employeeCode})`
        : parsed.data.userId;

      return submitAdminChangeRequest({
        requesterId: auth.actor.id,
        changeType: AdminChangeType.TOGGLE_USER_ACTIVE,
        summary: parsed.data.isActive
          ? `Mở khóa tài khoản: ${label}`
          : `Khóa tài khoản: ${label}`,
        payload: {
          userId: parsed.data.userId,
          isActive: parsed.data.isActive,
        },
        isEn: auth.isEn,
      });
    }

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

export async function resetUserPasswordAction(input: {
  userId: string;
  newPassword: string;
}): Promise<ActionResult> {
  const auth = await assertAdminContext();
  if (!auth.ok) return { success: false, error: auth.error };

  const parsed = resetUserPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: auth.isEn
        ? "New password must be at least 6 characters."
        : (parsed.error.issues[0]?.message ?? "Mật khẩu mới tối thiểu 6 ký tự."),
    };
  }

  try {
    const targetUser = await db.user.findUnique({
      where: { id: parsed.data.userId },
      select: {
        id: true,
        name: true,
        role: { select: { code: true } },
      },
    });

    if (!targetUser) {
      return {
        success: false,
        error: auth.isEn ? "User not found." : "Không tìm thấy tài khoản nhân sự.",
      };
    }

    if (
      !isSystemAdmin(auth.actor) &&
      isTopPrivilegedRole(targetUser.role.code)
    ) {
      return {
        success: false,
        error: auth.isEn
          ? "Only System Admin can reset passwords for Admin or Board of Directors accounts."
          : "Chỉ duy nhất Quản trị hệ thống (ADMIN) mới có quyền đặt lại mật khẩu cho tài khoản Admin / Ban Giám đốc.",
      };
    }

    const passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);

    if (!isSystemAdmin(auth.actor)) {
      return submitAdminChangeRequest({
        requesterId: auth.actor.id,
        changeType: AdminChangeType.RESET_USER_PASSWORD,
        summary: `Đặt lại mật khẩu tài khoản: ${targetUser.name}`,
        payload: {
          userId: targetUser.id,
          passwordHash,
        },
        isEn: auth.isEn,
      });
    }

    await db.$transaction([
      db.user.update({
        where: { id: targetUser.id },
        data: { passwordHash },
      }),
      db.loginAttempt.deleteMany({
        where: { userId: targetUser.id },
      }),
    ]);

    revalidateOrgPaths();
    return {
      success: true,
      message: auth.isEn
        ? `Password reset for "${targetUser.name}".`
        : `Đã đặt lại mật khẩu cho "${targetUser.name}".`,
    };
  } catch (error) {
    console.error("Lỗi đặt lại mật khẩu:", error);
    return {
      success: false,
      error: auth.isEn
        ? "Failed to reset password."
        : "Không thể đặt lại mật khẩu lúc này.",
    };
  }
}
