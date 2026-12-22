import { LeaveType } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { formatDateRangeVi, formatDateVi } from "./format";
import {
  calculateWorkingDays,
  createLeaveRequestSchema,
} from "@/features/leave-requests/schemas";

describe("formatDateVi & formatDateRangeVi", () => {
  it("formats dates in DD/MM/YYYY", () => {
    expect(formatDateVi("2026-12-25T00:00:00.000Z")).toBe("25/12/2026");
  });

  it("returns single date when start and end match, and range otherwise", () => {
    expect(
      formatDateRangeVi("2026-12-25T00:00:00.000Z", "2026-12-25T00:00:00.000Z")
    ).toBe("25/12/2026");
    expect(
      formatDateRangeVi("2026-12-25T00:00:00.000Z", "2026-12-28T00:00:00.000Z")
    ).toBe("25/12/2026 – 28/12/2026");
  });
});

describe("calculateWorkingDays", () => {
  it("counts weekdays only (Mon-Fri = 5 days)", () => {
    // 2026-12-21 is Monday, 2026-12-25 is Friday
    expect(calculateWorkingDays("2026-12-21", "2026-12-25").totalDays).toBe(5);
  });

  it("excludes Saturday and Sunday across a weekend span", () => {
    // 2026-12-25 (Fri) -> 2026-12-28 (Mon) = 2 working days
    expect(calculateWorkingDays("2026-12-25", "2026-12-28").totalDays).toBe(2);
  });

  it("returns 0 for weekend-only ranges", () => {
    // 2026-12-26 (Sat) -> 2026-12-27 (Sun)
    expect(calculateWorkingDays("2026-12-26", "2026-12-27").totalDays).toBe(0);
  });

  it("returns 0 when endDate is earlier than startDate", () => {
    expect(calculateWorkingDays("2026-12-25", "2026-12-21").totalDays).toBe(0);
  });
});

describe("createLeaveRequestSchema", () => {
  it("rejects leave requests that fall solely on weekends", () => {
    const result = createLeaveRequestSchema.safeParse({
      leaveType: LeaveType.ANNUAL,
      startDate: "2026-12-26",
      endDate: "2026-12-27",
      reason: "Nghỉ cuối tuần để giải quyết việc gia đình.",
    });

    expect(result.success).toBe(false);
  });

  it("accepts valid weekday leave requests", () => {
    const result = createLeaveRequestSchema.safeParse({
      leaveType: LeaveType.ANNUAL,
      startDate: "2026-12-21",
      endDate: "2026-12-23",
      reason: "Nghỉ phép năm đã bàn giao đầy đủ đầu việc cho nhóm.",
    });

    expect(result.success).toBe(true);
  });
});
