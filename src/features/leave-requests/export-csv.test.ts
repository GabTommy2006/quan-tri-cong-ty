import { describe, expect, it } from "vitest";
import {
  aggregateLeaveSummaryByEmployee,
  buildDetailedLeaveCsv,
  buildExportFilename,
  buildSummaryLeaveCsv,
  filterRequestsForExport,
  sanitizeCsvCell,
} from "./export-csv";
import type { LeaveRequestWithDetails } from "./types";

function makeRequest(
  overrides: Partial<{
    id: string;
    employeeCode: string;
    name: string;
    deptCode: string;
    deptName: string;
    roleCode: string;
    roleName: string;
    leaveType: LeaveRequestWithDetails["leaveType"];
    status: LeaveRequestWithDetails["status"];
    startDate: string;
    endDate: string;
    totalDays: number;
    reason: string;
    version: number;
  }>
): LeaveRequestWithDetails {
  return {
    id: overrides.id ?? "req-1",
    requesterId: "u-1",
    workflowId: "wf-1",
    leaveType: overrides.leaveType ?? "ANNUAL",
    startDate: new Date(overrides.startDate ?? "2026-12-10T00:00:00.000Z"),
    endDate: new Date(overrides.endDate ?? "2026-12-12T00:00:00.000Z"),
    totalDays: overrides.totalDays ?? 3,
    reason: overrides.reason ?? "Nghỉ phép năm về quê",
    status: overrides.status ?? "APPROVED",
    currentStepOrder: null,
    completedAt: new Date("2026-12-09T00:00:00.000Z"),
    createdAt: new Date("2026-12-08T00:00:00.000Z"),
    updatedAt: new Date("2026-12-09T00:00:00.000Z"),
    workflow: {
      version: overrides.version ?? 1,
      name: "Quy trình chuẩn",
    },
    requester: {
      employeeCode: overrides.employeeCode ?? "NV001",
      name: overrides.name ?? "Nguyễn Văn A",
      avatarUrl: null,
      role: {
        code: overrides.roleCode ?? "NV",
        name: overrides.roleName ?? "Nhân viên",
      },
      department: {
        code: overrides.deptCode ?? "ENG",
        name: overrides.deptName ?? "Phòng Kỹ thuật",
      },
    },
    approvalSteps: [],
  };
}

describe("sanitizeCsvCell", () => {
  it("vô hiệu hóa CSV Formula Injection (=, +, -, @)", () => {
    expect(sanitizeCsvCell("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
    expect(sanitizeCsvCell("+1+2")).toBe("'+1+2");
    expect(sanitizeCsvCell("-100")).toBe("'-100");
    expect(sanitizeCsvCell("@SUM(A1:A5)")).toBe("'@SUM(A1:A5)");
  });

  it("escape đúng dấu phẩy, ngoặc kép và ký tự xuống dòng", () => {
    expect(sanitizeCsvCell('Nghỉ "việc nhà", 2 ngày')).toBe(
      '"Nghỉ ""việc nhà"", 2 ngày"'
    );
    expect(sanitizeCsvCell("Dòng 1\nDòng 2")).toBe('"Dòng 1\nDòng 2"');
  });
});

describe("filterRequestsForExport", () => {
  const sample = [
    makeRequest({
      id: "r1",
      deptCode: "ENG",
      status: "APPROVED",
      startDate: "2026-12-05T00:00:00.000Z",
      endDate: "2026-12-06T00:00:00.000Z",
    }),
    makeRequest({
      id: "r2",
      deptCode: "HR",
      status: "PENDING",
      startDate: "2026-12-20T00:00:00.000Z",
      endDate: "2026-12-21T00:00:00.000Z",
    }),
    makeRequest({
      id: "r3",
      deptCode: "ENG",
      status: "APPROVED",
      startDate: "2026-11-10T00:00:00.000Z",
      endDate: "2026-11-12T00:00:00.000Z",
    }),
  ];

  it("lọc đúng theo tháng, phòng ban và chỉ đơn đã duyệt", () => {
    const res = filterRequestsForExport(sample, {
      periodType: "MONTH",
      year: 2026,
      month: 12,
      departmentCode: "ENG",
      statusScope: "APPROVED_ONLY",
    });
    expect(res.map((r) => r.id)).toEqual(["r1"]);
  });

  it("lọc đúng cả năm với tất cả phòng ban và trạng thái", () => {
    const res = filterRequestsForExport(sample, {
      periodType: "YEAR",
      year: 2026,
      month: 12,
      departmentCode: "ALL",
      statusScope: "ALL",
    });
    expect(res).toHaveLength(3);
  });
});

describe("buildDetailedLeaveCsv & buildSummaryLeaveCsv", () => {
  it("đính kèm UTF-8 BOM và gom tổng hợp ngày nghỉ chính xác theo nhân sự", () => {
    const requests = [
      makeRequest({
        id: "r1",
        employeeCode: "NV001",
        name: "Nguyễn Văn A",
        leaveType: "ANNUAL",
        status: "APPROVED",
        totalDays: 2,
      }),
      makeRequest({
        id: "r2",
        employeeCode: "NV001",
        name: "Nguyễn Văn A",
        leaveType: "SICK",
        status: "APPROVED",
        totalDays: 1,
      }),
      makeRequest({
        id: "r3",
        employeeCode: "NV001",
        name: "Nguyễn Văn A",
        leaveType: "ANNUAL",
        status: "PENDING",
        totalDays: 3,
      }),
    ];

    const summaryRows = aggregateLeaveSummaryByEmployee(requests, "vi");
    expect(summaryRows).toHaveLength(1);
    expect(summaryRows[0]).toMatchObject({
      employeeCode: "NV001",
      annualDays: 2,
      sickDays: 1,
      totalApprovedDays: 3,
      pendingCount: 1,
    });

    const summaryCsv = buildSummaryLeaveCsv(requests, "vi");
    expect(summaryCsv.startsWith("\uFEFF")).toBe(true);
    expect(summaryCsv).toContain("Mã NV,Họ tên,Phòng ban");
    expect(summaryCsv).toContain("NV001,Nguyễn Văn A");

    const detailedCsv = buildDetailedLeaveCsv(requests, "vi");
    expect(detailedCsv.startsWith("\uFEFF")).toBe(true);
    expect(detailedCsv).toContain("Quy trình,Ngày nộp,Ngày xử lý,Lý do");
  });

  it("tạo đúng tên file xuất báo cáo theo chế độ và kỳ", () => {
    expect(
      buildExportFilename("SUMMARY", { periodType: "MONTH", year: 2026, month: 5 })
    ).toBe("kora-tong-hop-nghi-phep-2026-05.csv");
    expect(
      buildExportFilename("DETAILED", { periodType: "YEAR", year: 2026, month: 12 })
    ).toBe("kora-chi-tiet-nghi-phep-2026.csv");
  });
});
