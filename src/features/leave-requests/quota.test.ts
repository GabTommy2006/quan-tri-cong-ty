import { describe, expect, it } from "vitest";
import {
  checkAnnualQuotaOverflow,
  computeAnnualLeaveQuota,
  DEFAULT_ANNUAL_LEAVE_QUOTA,
} from "./quota";

describe("computeAnnualLeaveQuota", () => {
  it("mặc định trả về quỹ 12 ngày khi chưa có đơn nào", () => {
    const res = computeAnnualLeaveQuota({ requests: [], year: 2026 });
    expect(res).toEqual({
      year: 2026,
      totalQuota: DEFAULT_ANNUAL_LEAVE_QUOTA,
      usedDays: 0,
      pendingDays: 0,
      remainingDays: 12,
      exceededDays: 0,
    });
  });

  it("chỉ tính đơn ANNUAL đã duyệt và đang chờ trong đúng năm chỉ định", () => {
    const res = computeAnnualLeaveQuota({
      totalQuota: 12,
      year: 2026,
      requests: [
        { leaveType: "ANNUAL", status: "APPROVED", startDate: "2026-03-10T00:00:00.000Z", totalDays: 3 },
        { leaveType: "ANNUAL", status: "PENDING", startDate: "2026-05-04T00:00:00.000Z", totalDays: 2 },
        { leaveType: "ANNUAL", status: "REJECTED", startDate: "2026-06-01T00:00:00.000Z", totalDays: 4 },
        { leaveType: "ANNUAL", status: "CANCELLED", startDate: "2026-07-01T00:00:00.000Z", totalDays: 5 },
        { leaveType: "SICK", status: "APPROVED", startDate: "2026-04-01T00:00:00.000Z", totalDays: 3 },
        { leaveType: "PERSONAL", status: "APPROVED", startDate: "2026-04-10T00:00:00.000Z", totalDays: 2 },
        { leaveType: "UNPAID", status: "APPROVED", startDate: "2026-04-15T00:00:00.000Z", totalDays: 10 },
        { leaveType: "ANNUAL", status: "APPROVED", startDate: "2025-12-20T00:00:00.000Z", totalDays: 5 },
      ],
    });

    expect(res.usedDays).toBe(3);
    expect(res.pendingDays).toBe(2);
    expect(res.remainingDays).toBe(7);
    expect(res.exceededDays).toBe(0);
  });

  it("tính đúng số ngày vượt quỹ khi nhân sự nghỉ khẩn cấp quá 12 ngày", () => {
    const res = computeAnnualLeaveQuota({
      totalQuota: 12,
      year: 2026,
      requests: [
        { leaveType: "ANNUAL", status: "APPROVED", startDate: "2026-02-01T00:00:00.000Z", totalDays: 10 },
        { leaveType: "ANNUAL", status: "PENDING", startDate: "2026-08-01T00:00:00.000Z", totalDays: 5 },
      ],
    });

    expect(res.usedDays).toBe(10);
    expect(res.pendingDays).toBe(5);
    expect(res.remainingDays).toBe(0);
    expect(res.exceededDays).toBe(3);
  });

  it("hỗ trợ quỹ phép tùy chỉnh theo thâm niên (VD: 15 ngày)", () => {
    const res = computeAnnualLeaveQuota({
      totalQuota: 15,
      year: 2026,
      requests: [
        { leaveType: "ANNUAL", status: "APPROVED", startDate: "2026-01-10T00:00:00.000Z", totalDays: 12 },
      ],
    });

    expect(res.totalQuota).toBe(15);
    expect(res.remainingDays).toBe(3);
    expect(res.exceededDays).toBe(0);
  });
});

describe("checkAnnualQuotaOverflow", () => {
  it("không cảnh báo khi đơn mới nằm trong số phép còn lại", () => {
    const summary = computeAnnualLeaveQuota({
      totalQuota: 12,
      year: 2026,
      requests: [
        { leaveType: "ANNUAL", status: "APPROVED", startDate: "2026-01-10T00:00:00.000Z", totalDays: 9 },
      ],
    });

    expect(checkAnnualQuotaOverflow(summary, 3)).toEqual({
      exceeds: false,
      overflowDays: 0,
      projectedTotal: 12,
    });
  });

  it("trả về đúng số ngày vượt quỹ để hiện cảnh báo mềm khi vượt 12 ngày", () => {
    const summary = computeAnnualLeaveQuota({
      totalQuota: 12,
      year: 2026,
      requests: [
        { leaveType: "ANNUAL", status: "APPROVED", startDate: "2026-01-10T00:00:00.000Z", totalDays: 10 },
        { leaveType: "ANNUAL", status: "PENDING", startDate: "2026-03-10T00:00:00.000Z", totalDays: 1 },
      ],
    });

    expect(checkAnnualQuotaOverflow(summary, 3)).toEqual({
      exceeds: true,
      overflowDays: 2,
      projectedTotal: 14,
    });
  });
});
