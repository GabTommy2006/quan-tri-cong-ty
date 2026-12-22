import { ApproverScope, ApprovalStepStatus, type Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import type { UserWithOrgContext } from "@/features/organization/types";
import {
  WorkflowError,
  type PlannedStepSnapshot,
  type StepAuthorityTarget,
  type WorkflowStepWithRole,
} from "../types";

type PrismaClientOrTx = Prisma.TransactionClient | typeof db;

/**
 * Kiểm tra xem một nhân sự (`actor`) có thẩm quyền xử lý bước duyệt hiện tại hay không.
 * - Phải đang hoạt động (`isActive = true`)
 * - Đúng chức vụ (`roleId === step.approverRoleId`)
 * - Nếu phạm vi `SAME_DEPARTMENT`: phải cùng phòng ban với phòng ban mục tiêu của bước duyệt.
 * - Nếu phạm vi `COMPANY_WIDE`: có hiệu lực toàn công ty (VD: Phó Giám đốc, Giám đốc).
 */
export function canUserActOnStep(
  actor: Pick<UserWithOrgContext, "isActive" | "roleId" | "departmentId">,
  step: StepAuthorityTarget
): boolean {
  if (!actor.isActive) {
    return false;
  }

  if (actor.roleId !== step.approverRoleId) {
    return false;
  }

  if (step.scope === ApproverScope.COMPANY_WIDE) {
    return true;
  }

  return Boolean(step.targetDepartmentId && actor.departmentId === step.targetDepartmentId);
}

export interface OverrideStepCandidate extends StepAuthorityTarget {
  id: string;
  stepOrder: number;
  stepName: string;
  status: ApprovalStepStatus;
  approverRole: {
    code: string;
    name: string;
    level: number;
  };
}

export interface ResolvedOverrideContext<T extends OverrideStepCandidate> {
  currentStepIndex: number;
  targetStepIndex: number;
  currentStep: T;
  targetStep: T;
  skippedSteps: T[];
  isTargetFinal: boolean;
}

/**
 * Xác định xem `actor` có đủ điều kiện duyệt/từ chối vượt quyền (Override) trên đơn đang PENDING hay không:
 * - Không phải người đã có quyền duyệt trực tiếp ở bước CURRENT.
 * - Có một bước WAITING phía sau khớp quyền duyệt (`canUserActOnStep`) và có `role.level` cao hơn bước CURRENT.
 * - Không cho phép tự duyệt vượt quyền cho chính mình (trừ bước chốt cuối cùng).
 */
export function resolveOverrideTargetStep<T extends OverrideStepCandidate>(
  actor: Pick<UserWithOrgContext, "id" | "isActive" | "roleId" | "departmentId" | "role">,
  requesterId: string,
  approvalSteps: T[]
): ResolvedOverrideContext<T> | null {
  if (!actor.isActive) {
    return null;
  }

  const currentStepIndex = approvalSteps.findIndex(
    (step) => step.status === ApprovalStepStatus.CURRENT
  );
  if (currentStepIndex === -1) {
    return null;
  }

  const currentStep = approvalSteps[currentStepIndex];

  // Nếu actor đã có quyền duyệt trực tiếp ở bước CURRENT thì dùng luồng duyệt thường
  if (canUserActOnStep(actor, currentStep)) {
    return null;
  }

  // Phải có cấp bậc cao hơn rõ ràng so với chức vụ ở bước đang kẹt
  if (actor.role.level <= currentStep.approverRole.level) {
    return null;
  }

  for (let i = currentStepIndex + 1; i < approvalSteps.length; i++) {
    const candidate = approvalSteps[i];
    if (candidate.status !== ApprovalStepStatus.WAITING) {
      continue;
    }

    if (!canUserActOnStep(actor, candidate)) {
      continue;
    }

    const isTargetFinal = i === approvalSteps.length - 1;
    if (!isTargetFinal && actor.id === requesterId) {
      continue;
    }

    const skippedSteps = approvalSteps
      .slice(currentStepIndex, i)
      .filter(
        (step) =>
          step.status === ApprovalStepStatus.CURRENT ||
          step.status === ApprovalStepStatus.WAITING
      );

    return {
      currentStepIndex,
      targetStepIndex: i,
      currentStep,
      targetStep: candidate,
      skippedSteps,
      isTargetFinal,
    };
  }

  return null;
}

/**
 * Tìm danh sách những người thực tế có quyền duyệt một bước cụ thể (phục vụ hiển thị UI & kiểm tra khuyết nhân sự).
 */
export async function findEligibleApproversForStep(
  step: StepAuthorityTarget,
  options?: {
    client?: PrismaClientOrTx;
    excludeUserId?: string;
  }
) {
  const client = options?.client ?? db;

  return client.user.findMany({
    where: {
      isActive: true,
      roleId: step.approverRoleId,
      ...(step.scope === ApproverScope.SAME_DEPARTMENT && step.targetDepartmentId
        ? { departmentId: step.targetDepartmentId }
        : {}),
      ...(options?.excludeUserId ? { id: { not: options.excludeUserId } } : {}),
    },
    select: { name: true },
    orderBy: {
      employeeCode: "asc",
    },
  });
}

/**
 * Lập kế hoạch Snapshot các bước duyệt tại thời điểm nộp đơn:
 * - Nhân viên thường (NV) nộp: Bước 1 (TN) = CURRENT, Bước 2 (TP), 3 (PGĐ), 4 (GĐ) = WAITING.
 * - Cấp quản lý tự nộp đơn (VD: TP nộp đơn): Tự động SKIPPED các bước <= cấp bậc người nộp (trừ bước chốt cuối cùng).
 * - Phòng ban khuyết vị trí trung gian (VD: phòng không có TN): Tự động SKIPPED để luồng không bị kẹt.
 */
export async function buildInitialStepSnapshots(
  tx: Prisma.TransactionClient,
  requester: UserWithOrgContext,
  workflowSteps: WorkflowStepWithRole[]
): Promise<{
  snapshots: PlannedStepSnapshot[];
  firstActiveStepOrder: number;
}> {
  if (workflowSteps.length === 0) {
    throw new WorkflowError(
      "Quy trình phê duyệt chưa được cấu hình bước duyệt nào.",
      "WORKFLOW_NOT_FOUND"
    );
  }

  const now = new Date();
  const snapshots: PlannedStepSnapshot[] = [];
  let assignedCurrentStepOrder: number | null = null;

  for (let index = 0; index < workflowSteps.length; index++) {
    const wfStep = workflowSteps[index];
    const isFinalStep = index === workflowSteps.length - 1;
    const targetDepartmentId =
      wfStep.scope === ApproverScope.SAME_DEPARTMENT ? requester.departmentId : null;

    // Nếu chưa tìm được bước CURRENT đầu tiên, kiểm tra xem bước này có cần tự động bỏ qua không
    if (assignedCurrentStepOrder === null) {
      // 1. Bỏ qua các bước trung gian có cấp bậc <= người nộp đơn
      if (!isFinalStep && requester.role.level >= wfStep.approverRole.level) {
        snapshots.push({
          stepOrder: wfStep.stepOrder,
          stepName: wfStep.name,
          approverRoleId: wfStep.approverRoleId,
          scope: wfStep.scope,
          targetDepartmentId,
          status: ApprovalStepStatus.SKIPPED,
          comment: `Tự động bỏ qua do người nộp đơn giữ chức vụ ${requester.role.name}`,
          actedAt: now,
        });
        continue;
      }

      // 2. Kiểm tra có nhân sự đang đảm nhiệm vai trò duyệt ở bước này không
      const eligibleApprovers = await findEligibleApproversForStep(
        {
          approverRoleId: wfStep.approverRoleId,
          scope: wfStep.scope,
          targetDepartmentId,
        },
        {
          client: tx,
          // Không cho tự duyệt bước trung gian của chính mình; bước cuối cùng (GĐ) vẫn giữ nếu người nộp là GĐ
          excludeUserId: isFinalStep ? undefined : requester.id,
        }
      );

      if (eligibleApprovers.length === 0) {
        if (!isFinalStep) {
          snapshots.push({
            stepOrder: wfStep.stepOrder,
            stepName: wfStep.name,
            approverRoleId: wfStep.approverRoleId,
            scope: wfStep.scope,
            targetDepartmentId,
            status: ApprovalStepStatus.SKIPPED,
            comment: `Tự động bỏ qua do hiện không có nhân sự giữ vị trí ${wfStep.approverRole.name} phù hợp`,
            actedAt: now,
          });
          continue;
        }

        throw new WorkflowError(
          `Không tìm thấy nhân sự giữ chức vụ ${wfStep.approverRole.name} để phê duyệt bước cuối cùng.`,
          "NO_APPROVER_AVAILABLE"
        );
      }

      // Bước hợp lệ đầu tiên sẽ nhận trạng thái CURRENT
      assignedCurrentStepOrder = wfStep.stepOrder;
      snapshots.push({
        stepOrder: wfStep.stepOrder,
        stepName: wfStep.name,
        approverRoleId: wfStep.approverRoleId,
        scope: wfStep.scope,
        targetDepartmentId,
        status: ApprovalStepStatus.CURRENT,
        comment: null,
        actedAt: null,
      });
    } else {
      // Các bước phía sau bước CURRENT sẽ ở trạng thái WAITING chờ tới lượt
      snapshots.push({
        stepOrder: wfStep.stepOrder,
        stepName: wfStep.name,
        approverRoleId: wfStep.approverRoleId,
        scope: wfStep.scope,
        targetDepartmentId,
        status: ApprovalStepStatus.WAITING,
        comment: null,
        actedAt: null,
      });
    }
  }

  if (assignedCurrentStepOrder === null) {
    throw new WorkflowError(
      "Không xác định được người phê duyệt hợp lệ cho đơn này.",
      "NO_APPROVER_AVAILABLE"
    );
  }

  return {
    snapshots,
    firstActiveStepOrder: assignedCurrentStepOrder,
  };
}
