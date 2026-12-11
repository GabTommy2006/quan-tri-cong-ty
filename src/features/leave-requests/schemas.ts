import { LeaveType } from "@prisma/client";
import { z } from "zod";

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function parseIsoDate(value: string): Date {
  if (!ISO_DATE_REGEX.test(value)) return new Date(NaN);

  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
    ? date
    : new Date(NaN);
}

/**
 * Tính số ngày làm việc thực tế (từ Thứ 2 đến Thứ 6, KHÔNG tính Thứ 7 và Chủ nhật).
 */
export function calculateWorkingDays(startDateIso: string, endDateIso: string): {
  startDate: Date;
  endDate: Date;
  totalDays: number;
} {
  const startDate = parseIsoDate(startDateIso);
  const endDate = parseIsoDate(endDateIso);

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
  .superRefine((data, ctx) => {
    const { startDate, endDate, totalDays } = calculateWorkingDays(data.startDate, data.endDate);
    for (const [field, date] of [["startDate", startDate], ["endDate", endDate]] as const) {
      if (Number.isNaN(date.getTime()) && ISO_DATE_REGEX.test(data[field])) {
        ctx.addIssue({ code: "custom", path: [field], message: "Ngày đã chọn không tồn tại." });
      }
    }

    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) return;

    if (endDate < startDate) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.",
      });
    } else if (totalDays === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Khoảng thời gian đã chọn chỉ rơi vào Thứ 7 và Chủ nhật (0 ngày làm việc).",
      });
    }
  });

export type CreateLeaveRequestPayload = z.infer<typeof createLeaveRequestSchema>;
