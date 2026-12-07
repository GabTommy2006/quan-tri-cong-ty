import { LeaveType } from "@prisma/client";
import { z } from "zod";

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const createLeaveRequestSchema = z
  .object({
    leaveType: z.nativeEnum(LeaveType, {
      errorMap: () => ({ message: "Vui lòng chọn loại nghỉ phép hợp lệ." }),
    }),
    startDate: z
      .string()
      .regex(ISO_DATE_REGEX, "Ngày bắt đầu không đúng định dạng YYYY-MM-DD."),
    endDate: z
      .string()
      .regex(ISO_DATE_REGEX, "Ngày kết thúc không đúng định dạng YYYY-MM-DD."),
    reason: z
      .string()
      .trim()
      .min(5, "Vui lòng nhập lý do xin nghỉ tối thiểu 5 ký tự.")
      .max(1000, "Lý do xin nghỉ tối đa 1000 ký tự."),
  })
  .refine(
    (data) => {
      const start = new Date(`${data.startDate}T00:00:00.000Z`);
      const end = new Date(`${data.endDate}T00:00:00.000Z`);
      return !Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && end >= start;
    },
    {
      message: "Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.",
      path: ["endDate"],
    }
  );

export type CreateLeaveRequestPayload = z.infer<typeof createLeaveRequestSchema>;

/**
 * Tính tổng số ngày nghỉ (tính cả ngày bắt đầu và ngày kết thúc).
 */
export function calculateInclusiveDays(startDateIso: string, endDateIso: string): {
  startDate: Date;
  endDate: Date;
  totalDays: number;
} {
  const startDate = new Date(`${startDateIso}T00:00:00.000Z`);
  const endDate = new Date(`${endDateIso}T00:00:00.000Z`);
  const diffMs = endDate.getTime() - startDate.getTime();
  const totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1;

  return {
    startDate,
    endDate,
    totalDays: Math.max(1, totalDays),
  };
}
