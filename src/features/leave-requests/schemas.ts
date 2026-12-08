import { LeaveType } from "@prisma/client";
import { z } from "zod";

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Tính số ngày làm việc thực tế (từ Thứ 2 đến Thứ 6, KHÔNG tính Thứ 7 và Chủ nhật).
 */
export function calculateWorkingDays(startDateIso: string, endDateIso: string): {
  startDate: Date;
  endDate: Date;
  totalDays: number;
} {
  const startDate = new Date(`${startDateIso}T00:00:00.000Z`);
  const endDate = new Date(`${endDateIso}T00:00:00.000Z`);

  if (
    Number.isNaN(startDate.getTime()) ||
    Number.isNaN(endDate.getTime()) ||
    endDate < startDate
  ) {
    return { startDate, endDate, totalDays: 0 };
  }

  let workingDays = 0;
  const cursor = new Date(startDate);
  while (cursor <= endDate) {
    const dayOfWeek = cursor.getUTCDay(); // 0 = Chủ nhật, 6 = Thứ 7
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      workingDays++;
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return {
    startDate,
    endDate,
    totalDays: workingDays,
  };
}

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
  )
  .refine(
    (data) => calculateWorkingDays(data.startDate, data.endDate).totalDays > 0,
    {
      message:
        "Khoảng thời gian đã chọn chỉ rơi vào Thứ 7 và Chủ nhật (0 ngày làm việc).",
      path: ["endDate"],
    }
  );

export type CreateLeaveRequestPayload = z.infer<typeof createLeaveRequestSchema>;
