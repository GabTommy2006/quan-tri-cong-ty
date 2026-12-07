import { db } from "@/lib/db";
import type { Prisma } from "@prisma/client";
import type { WorkflowCode, WorkflowWithSteps } from "../types";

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
