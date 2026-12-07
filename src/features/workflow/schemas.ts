import { z } from "zod";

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

export type ApproveStepPayload = z.infer<typeof approveStepSchema>;
export type RejectStepPayload = z.infer<typeof rejectStepSchema>;
