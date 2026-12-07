import type { ApproverScope, ApprovalStepStatus, Prisma } from "@prisma/client";

export const WORKFLOW_CODES = {
  LEAVE_REQUEST: "LEAVE_REQUEST",
} as const;

export type WorkflowCode = (typeof WORKFLOW_CODES)[keyof typeof WORKFLOW_CODES];

export type WorkflowWithSteps = Prisma.WorkflowGetPayload<{
  include: {
    steps: {
      include: {
        approverRole: true;
      };
    };
  };
}>;

export type WorkflowStepWithRole = WorkflowWithSteps["steps"][number];

export interface StepAuthorityTarget {
  approverRoleId: string;
  scope: ApproverScope;
  targetDepartmentId: string | null;
}

export interface PlannedStepSnapshot {
  stepOrder: number;
  stepName: string;
  approverRoleId: string;
  scope: ApproverScope;
  targetDepartmentId: string | null;
  status: ApprovalStepStatus;
  comment: string | null;
  actedAt: Date | null;
}

export type WorkflowErrorCode =
  | "WORKFLOW_NOT_FOUND"
  | "REQUEST_NOT_FOUND"
  | "INVALID_STATE"
  | "FORBIDDEN"
  | "VALIDATION_ERROR"
  | "NO_APPROVER_AVAILABLE";

export class WorkflowError extends Error {
  public readonly code: WorkflowErrorCode;

  constructor(message: string, code: WorkflowErrorCode) {
    super(message);
    this.name = "WorkflowError";
    this.code = code;
  }
}
