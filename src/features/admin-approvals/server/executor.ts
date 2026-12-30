import {
  AdminChangeType,
  ApproverScope,
  type Prisma,
} from "@prisma/client";
import {
  LOCKED_ROLE_CODES,
  SYSTEM_ROLE_CODES,
} from "@/features/organization/types";
import { WORKFLOW_CODES } from "@/features/workflow/types";

export class AdminChangeExecutionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AdminChangeExecutionError";
  }
}

interface CreateDeptPayload {
  code: string;
  name: string;
  parentId: string | null;
}

interface UpdateDeptPayload {
  id: string;
  name: string;
  parentId: string | null;
}

interface CreateRolePayload {
  code: string;
  name: string;
  level: number;
  description: string | null;
}

interface UpdateRolePayload {
  id: string;
  name: string;
  level: number;
  description: string | null;
}

interface CreateUserPayload {
  employeeCode: string;
  name: string;
  email: string;
  passwordHash: string;
  departmentId: string;
  roleId: string;
  phone?: string | null;
  gender?: string | null;
  dateOfBirth?: string | null;
  placeOfBirth?: string | null;
  hometown?: string | null;
  residenceAddress?: string | null;
  annualLeaveQuota?: number;
}

interface UpdateUserAssignmentPayload {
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
}

interface ToggleUserActivePayload {
  userId: string;
  isActive: boolean;
}

interface ResetUserPasswordPayload {
  userId: string;
  passwordHash: string;
}

interface PublishWorkflowPayload {
  code: string;
  name: string;
  description: string | null;
  steps: Array<{
    name: string;
    approverRoleId: string;
    scope: ApproverScope;
  }>;
}

interface ActivateWorkflowPayload {
  workflowId: string;
}

interface UpdateMyProfilePayload {
  userId: string;
  phone?: string | null;
  gender?: string | null;
  dateOfBirth?: string | null;
  placeOfBirth?: string | null;
  hometown?: string | null;
  residenceAddress?: string | null;
  avatarUrl?: string | null;
}

async function hasDepartmentCycle(
  tx: Prisma.TransactionClient,
  departmentId: string,
  candidateParentId: string | null
): Promise<boolean> {
  let cursor = candidateParentId;
  const visited = new Set<string>([departmentId]);
  while (cursor) {
    if (visited.has(cursor)) return true;
    visited.add(cursor);
    const parent = await tx.department.findUnique({
      where: { id: cursor },
      select: { parentId: true },
    });
    cursor = parent?.parentId ?? null;
  }
  return false;
}

/**
 * Thực thi payload của một AdminChangeRequest sau khi ADMIN phê duyệt.
 * Chạy bên trong cùng transaction với bước chốt APPROVED để đảm bảo toàn vẹn dữ liệu.
 */
export async function executeAdminChangePayload(
  tx: Prisma.TransactionClient,
  changeType: AdminChangeType,
  rawPayload: Prisma.JsonValue
): Promise<void> {
  switch (changeType) {
    case AdminChangeType.CREATE_DEPARTMENT: {
      const p = rawPayload as unknown as CreateDeptPayload;
      await tx.department.create({
        data: {
          code: p.code,
          name: p.name,
          parentId: p.parentId,
        },
      });
      return;
    }

    case AdminChangeType.UPDATE_DEPARTMENT: {
      const p = rawPayload as unknown as UpdateDeptPayload;
      if (await hasDepartmentCycle(tx, p.id, p.parentId)) {
        throw new AdminChangeExecutionError(
          "Không thể áp dụng vì phát sinh vòng lặp phòng ban cha – con."
        );
      }
      await tx.department.update({
        where: { id: p.id },
        data: { name: p.name, parentId: p.parentId },
      });
      return;
    }

    case AdminChangeType.CREATE_ROLE: {
      const p = rawPayload as unknown as CreateRolePayload;
      await tx.role.create({
        data: {
          code: p.code,
          name: p.name,
          level: p.level,
          description: p.description,
        },
      });
      return;
    }

    case AdminChangeType.UPDATE_ROLE: {
      const p = rawPayload as unknown as UpdateRolePayload;
      const existing = await tx.role.findUnique({
        where: { id: p.id },
        select: { code: true, level: true },
      });
      if (!existing) {
        throw new AdminChangeExecutionError("Chức vụ không còn tồn tại.");
      }
      if (LOCKED_ROLE_CODES.has(existing.code)) {
        throw new AdminChangeExecutionError(
          "Không thể chỉnh sửa 3 chức vụ trọng yếu (ADMIN, PGĐ, GĐ)."
        );
      }
      await tx.role.update({
        where: { id: p.id },
        data: {
          name: p.name,
          level: SYSTEM_ROLE_CODES.has(existing.code) ? existing.level : p.level,
          description: p.description,
        },
      });
      return;
    }

    case AdminChangeType.CREATE_USER: {
      const p = rawPayload as unknown as CreateUserPayload;
      await tx.user.create({
        data: {
          employeeCode: p.employeeCode,
          name: p.name,
          email: p.email,
          passwordHash: p.passwordHash,
          departmentId: p.departmentId,
          roleId: p.roleId,
          phone: p.phone ?? null,
          gender: p.gender ?? null,
          dateOfBirth: p.dateOfBirth ? new Date(`${p.dateOfBirth}T00:00:00.000Z`) : null,
          placeOfBirth: p.placeOfBirth ?? null,
          hometown: p.hometown ?? null,
          residenceAddress: p.residenceAddress ?? null,
          annualLeaveQuota: p.annualLeaveQuota ?? 12,
          isActive: true,
        },
      });
      return;
    }

    case AdminChangeType.UPDATE_USER_ASSIGNMENT: {
      const p = rawPayload as unknown as UpdateUserAssignmentPayload;
      await tx.user.update({
        where: { id: p.userId },
        data: {
          name: p.name,
          departmentId: p.departmentId,
          roleId: p.roleId,
          ...(p.phone !== undefined ? { phone: p.phone } : {}),
          ...(p.gender !== undefined ? { gender: p.gender } : {}),
          ...(p.dateOfBirth !== undefined
            ? {
                dateOfBirth: p.dateOfBirth
                  ? new Date(`${p.dateOfBirth}T00:00:00.000Z`)
                  : null,
              }
            : {}),
          ...(p.placeOfBirth !== undefined
            ? { placeOfBirth: p.placeOfBirth }
            : {}),
          ...(p.hometown !== undefined ? { hometown: p.hometown } : {}),
          ...(p.residenceAddress !== undefined
            ? { residenceAddress: p.residenceAddress }
            : {}),
          ...(p.annualLeaveQuota !== undefined
            ? { annualLeaveQuota: p.annualLeaveQuota }
            : {}),
        },
      });
      return;
    }

    case AdminChangeType.TOGGLE_USER_ACTIVE: {
      const p = rawPayload as unknown as ToggleUserActivePayload;
      await tx.user.update({
        where: { id: p.userId },
        data: { isActive: p.isActive },
      });
      if (p.isActive) {
        await tx.loginAttempt.deleteMany({
          where: { userId: p.userId },
        });
      }
      return;
    }

    case AdminChangeType.RESET_USER_PASSWORD: {
      const p = rawPayload as unknown as ResetUserPasswordPayload;
      await tx.user.update({
        where: { id: p.userId },
        data: { passwordHash: p.passwordHash },
      });
      await tx.loginAttempt.deleteMany({
        where: { userId: p.userId },
      });
      return;
    }

    case AdminChangeType.PUBLISH_WORKFLOW: {
      const p = rawPayload as unknown as PublishWorkflowPayload;
      const code = p.code || WORKFLOW_CODES.LEAVE_REQUEST;

      await tx.$queryRaw`
        SELECT id FROM "Workflow" WHERE code = ${code} FOR UPDATE
      `;

      const latest = await tx.workflow.findFirst({
        where: { code },
        orderBy: { version: "desc" },
        select: { version: true },
      });

      const nextVersion = (latest?.version ?? 0) + 1;

      await tx.workflow.updateMany({
        where: { code, isActive: true },
        data: { isActive: false },
      });

      await tx.workflow.create({
        data: {
          code,
          name: p.name,
          description: p.description,
          version: nextVersion,
          isActive: true,
          steps: {
            create: p.steps.map((step, idx) => ({
              stepOrder: idx + 1,
              name: step.name,
              approverRoleId: step.approverRoleId,
              scope: step.scope,
            })),
          },
        },
      });
      return;
    }

    case AdminChangeType.ACTIVATE_WORKFLOW: {
      const p = rawPayload as unknown as ActivateWorkflowPayload;
      const target = await tx.workflow.findUnique({
        where: { id: p.workflowId },
        select: {
          id: true,
          code: true,
          steps: {
            orderBy: { stepOrder: "desc" },
            take: 1,
            select: {
              approverRole: {
                select: {
                  _count: { select: { users: { where: { isActive: true } } } },
                },
              },
            },
          },
        },
      });

      if (!target) {
        throw new AdminChangeExecutionError(
          "Phiên bản quy trình không còn tồn tại."
        );
      }

      if ((target.steps[0]?.approverRole._count.users ?? 0) === 0) {
        throw new AdminChangeExecutionError(
          "Không thể kích hoạt vì bước chốt cuối hiện không có nhân sự hoạt động."
        );
      }

      await tx.$queryRaw`
        SELECT id FROM "Workflow" WHERE code = ${target.code} FOR UPDATE
      `;

      await tx.workflow.updateMany({
        where: { code: target.code, isActive: true },
        data: { isActive: false },
      });

      await tx.workflow.update({
        where: { id: target.id },
        data: { isActive: true },
      });
      return;
    }

    case AdminChangeType.UPDATE_MY_PROFILE: {
      const p = rawPayload as unknown as UpdateMyProfilePayload;
      await tx.user.update({
        where: { id: p.userId },
        data: {
          ...(p.phone !== undefined ? { phone: p.phone } : {}),
          ...(p.gender !== undefined ? { gender: p.gender } : {}),
          ...(p.dateOfBirth !== undefined
            ? {
                dateOfBirth: p.dateOfBirth
                  ? new Date(`${p.dateOfBirth}T00:00:00.000Z`)
                  : null,
              }
            : {}),
          ...(p.placeOfBirth !== undefined
            ? { placeOfBirth: p.placeOfBirth }
            : {}),
          ...(p.hometown !== undefined ? { hometown: p.hometown } : {}),
          ...(p.residenceAddress !== undefined
            ? { residenceAddress: p.residenceAddress }
            : {}),
          ...(p.avatarUrl !== undefined ? { avatarUrl: p.avatarUrl } : {}),
        },
      });
      return;
    }
  }
}
