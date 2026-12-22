import { db } from "@/lib/db";
import type { Prisma } from "@prisma/client";
import {
  WORKFLOW_CODES,
  type WorkflowCode,
  type WorkflowWithSteps,
} from "../types";

type PrismaClientOrTx = Prisma.TransactionClient | typeof db;

/**
 * Lấy quy trình đang kích hoạt (isActive = true) mới nhất theo mã quy trình.
 */
export async function getActiveWorkflowByCode(
  code: WorkflowCode,
  client: PrismaClientOrTx = db
): Promise<WorkflowWithSteps | null> {
  return client.workflow.findFirst({
    where: {
      code,
      isActive: true,
    },
    orderBy: {
      version: "desc",
    },
    include: {
      steps: {
        orderBy: {
          stepOrder: "asc",
        },
        include: {
          approverRole: true,
        },
      },
    },
  });
}

/**
 * Lấy toàn bộ lịch sử phiên bản quy trình + danh sách chức vụ (kèm số nhân sự đang hoạt động)
 * cho trang quản trị Workflow Builder (/admin/workflows).
 */
export async function getWorkflowAdminData(
  code: WorkflowCode = WORKFLOW_CODES.LEAVE_REQUEST
) {
  const [versions, roles] = await Promise.all([
    db.workflow.findMany({
      where: { code },
      orderBy: { version: "desc" },
      select: {
        id: true,
        code: true,
        name: true,
        description: true,
        version: true,
        isActive: true,
        createdAt: true,
        steps: {
          orderBy: { stepOrder: "asc" },
          select: {
            id: true,
            stepOrder: true,
            name: true,
            approverRoleId: true,
            scope: true,
            approverRole: {
              select: {
                id: true,
                code: true,
                name: true,
                level: true,
              },
            },
          },
        },
        _count: {
          select: {
            leaveRequests: true,
          },
        },
      },
    }),
    db.role.findMany({
      where: {
        code: { not: "ADMIN" },
      },
      orderBy: [{ level: "asc" }, { code: "asc" }],
      select: {
        id: true,
        code: true,
        name: true,
        level: true,
        _count: {
          select: {
            users: {
              where: { isActive: true },
            },
          },
        },
      },
    }),
  ]);

  return { versions, roles };
}

export type WorkflowAdminData = Awaited<ReturnType<typeof getWorkflowAdminData>>;
