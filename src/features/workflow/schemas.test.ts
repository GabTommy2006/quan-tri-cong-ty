import { ApproverScope } from "@prisma/client";
import { describe, expect, it } from "vitest";
import {
  overrideDecisionSchema,
  publishWorkflowVersionSchema,
} from "./schemas";
import { WORKFLOW_CODES } from "./types";

describe("publishWorkflowVersionSchema", () => {
  it("accepts a valid multi-step workflow definition", () => {
    const parsed = publishWorkflowVersionSchema.safeParse({
      code: WORKFLOW_CODES.LEAVE_REQUEST,
      name: "Quy trình nghỉ phép v2",
      description: "Rút gọn còn 2 cấp duyệt",
      steps: [
        {
          name: "Trưởng phòng phê duyệt",
          approverRoleId: "role-tp",
          scope: ApproverScope.SAME_DEPARTMENT,
        },
        {
          name: "Giám đốc chốt đơn",
          approverRoleId: "role-gd",
          scope: ApproverScope.COMPANY_WIDE,
        },
      ],
    });

    expect(parsed.success).toBe(true);
  });

  it("rejects workflow with zero steps", () => {
    const parsed = publishWorkflowVersionSchema.safeParse({
      code: WORKFLOW_CODES.LEAVE_REQUEST,
      name: "Quy trình rỗng",
      steps: [],
    });

    expect(parsed.success).toBe(false);
  });

  it("rejects workflow with more than 10 steps", () => {
    const steps = Array.from({ length: 11 }, (_, idx) => ({
      name: `Bước ${idx + 1}`,
      approverRoleId: "role-gd",
      scope: ApproverScope.COMPANY_WIDE,
    }));

    const parsed = publishWorkflowVersionSchema.safeParse({
      code: WORKFLOW_CODES.LEAVE_REQUEST,
      name: "Quy trình quá dài",
      steps,
    });

    expect(parsed.success).toBe(false);
  });
});

describe("overrideDecisionSchema", () => {
  it("rejects empty or too-short override reasons", () => {
    expect(
      overrideDecisionSchema.safeParse({ requestId: "req-1", reason: "  " })
        .success
    ).toBe(false);
    expect(
      overrideDecisionSchema.safeParse({ requestId: "req-1", reason: "ab" })
        .success
    ).toBe(false);
  });

  it("accepts valid override reasons and trims whitespace", () => {
    const parsed = overrideDecisionSchema.safeParse({
      requestId: "req-1",
      reason: "  Trưởng nhóm đi công tác  ",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.reason).toBe("Trưởng nhóm đi công tác");
    }
  });
});
