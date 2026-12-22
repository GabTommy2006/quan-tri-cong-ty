import { ApproverScope } from "@prisma/client";
import { z } from "zod";
import { WORKFLOW_CODES } from "./types";

export const approveStepSchema = z.object({
  requestId: z.string().min(1, "Mã đơn không hợp lệ."),
  comment: z
    .string()
    .max(500, "Ghi chú phê duyệt tối đa 500 ký tự.")
    .optional(),
});

export const rejectStepSchema = z.object({
  requestId: z.string().min(1, "Mã đơn không hợp lệ."),
  reason: z
    .string()
    .trim()
    .min(3, "Vui lòng nhập lý do từ chối tối thiểu 3 ký tự.")
    .max(500, "Lý do từ chối tối đa 500 ký tự."),
});

export const overrideDecisionSchema = z.object({
  requestId: z.string().min(1, "Mã đơn không hợp lệ."),
  reason: z
    .string()
    .trim()
    .min(3, "Vui lòng nhập lý do vượt quyền tối thiểu 3 ký tự.")
    .max(500, "Lý do vượt quyền tối đa 500 ký tự."),
});

export const workflowStepInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Tên bước tối thiểu 2 ký tự.")
    .max(120, "Tên bước tối đa 120 ký tự."),
  approverRoleId: z.string().min(1, "Vui lòng chọn chức vụ phê duyệt."),
  scope: z.nativeEnum(ApproverScope),
});

export const publishWorkflowVersionSchema = z.object({
  code: z.literal(WORKFLOW_CODES.LEAVE_REQUEST).default(WORKFLOW_CODES.LEAVE_REQUEST),
  name: z
    .string()
    .trim()
    .min(2, "Tên quy trình tối thiểu 2 ký tự.")
    .max(120, "Tên quy trình tối đa 120 ký tự."),
  description: z
    .string()
    .trim()
    .max(300, "Mô tả quy trình tối đa 300 ký tự.")
    .nullable()
    .optional(),
  steps: z
    .array(workflowStepInputSchema)
    .min(1, "Quy trình cần ít nhất 1 bước phê duyệt.")
    .max(10, "Quy trình tối đa 10 bước phê duyệt."),
});

export const activateWorkflowVersionSchema = z.object({
  workflowId: z.string().min(1, "Mã phiên bản quy trình không hợp lệ."),
});

export type ApproveStepPayload = z.infer<typeof approveStepSchema>;
export type RejectStepPayload = z.infer<typeof rejectStepSchema>;
export type OverrideDecisionPayload = z.infer<typeof overrideDecisionSchema>;
export type PublishWorkflowVersionPayload = z.infer<
  typeof publishWorkflowVersionSchema
>;
export type ActivateWorkflowVersionPayload = z.infer<
  typeof activateWorkflowVersionSchema
>;
