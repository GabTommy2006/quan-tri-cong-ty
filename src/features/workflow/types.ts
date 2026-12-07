export const WORKFLOW_CODES = {
  LEAVE_REQUEST: "LEAVE_REQUEST",
} as const;

export type WorkflowCode = (typeof WORKFLOW_CODES)[keyof typeof WORKFLOW_CODES];
