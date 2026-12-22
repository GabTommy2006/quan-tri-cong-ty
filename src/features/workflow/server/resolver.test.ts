import { ApprovalStepStatus, ApproverScope } from "@prisma/client";
import { describe, expect, it } from "vitest";
import {
  canUserActOnStep,
  resolveOverrideTargetStep,
  type OverrideStepCandidate,
} from "./resolver";

function makeSteps(targetDeptId = "dept-dev"): OverrideStepCandidate[] {
  return [
    {
      id: "step-1",
      stepOrder: 1,
      stepName: "Trưởng nhóm xem xét",
      approverRoleId: "role-tn",
      scope: ApproverScope.SAME_DEPARTMENT,
      targetDepartmentId: targetDeptId,
      status: ApprovalStepStatus.CURRENT,
      approverRole: { code: "TN", name: "Trưởng nhóm", level: 2 },
    },
    {
      id: "step-2",
      stepOrder: 2,
      stepName: "Trưởng phòng phê duyệt",
      approverRoleId: "role-tp",
      scope: ApproverScope.SAME_DEPARTMENT,
      targetDepartmentId: targetDeptId,
      status: ApprovalStepStatus.WAITING,
      approverRole: { code: "TP", name: "Trưởng phòng", level: 3 },
    },
    {
      id: "step-3",
      stepOrder: 3,
      stepName: "Phó Giám đốc thẩm định",
      approverRoleId: "role-pgd",
      scope: ApproverScope.COMPANY_WIDE,
      targetDepartmentId: null,
      status: ApprovalStepStatus.WAITING,
      approverRole: { code: "PGD", name: "Phó Giám đốc", level: 4 },
    },
    {
      id: "step-4",
      stepOrder: 4,
      stepName: "Giám đốc phê duyệt",
      approverRoleId: "role-gd",
      scope: ApproverScope.COMPANY_WIDE,
      targetDepartmentId: null,
      status: ApprovalStepStatus.WAITING,
      approverRole: { code: "GD", name: "Giám đốc", level: 5 },
    },
  ];
}

function makeActor(overrides: {
  id?: string;
  isActive?: boolean;
  roleId: string;
  departmentId: string;
  code: string;
  name: string;
  level: number;
}) {
  return {
    id: overrides.id ?? "user-actor",
    isActive: overrides.isActive ?? true,
    roleId: overrides.roleId,
    departmentId: overrides.departmentId,
    role: {
      id: overrides.roleId,
      code: overrides.code,
      name: overrides.name,
      level: overrides.level,
      description: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  };
}

describe("canUserActOnStep", () => {
  const sameDeptStep = {
    approverRoleId: "role-tn",
    scope: ApproverScope.SAME_DEPARTMENT,
    targetDepartmentId: "dept-dev",
  };

  const companyWideStep = {
    approverRoleId: "role-gd",
    scope: ApproverScope.COMPANY_WIDE,
    targetDepartmentId: null,
  };

  it("allows active manager with matching role in the same department", () => {
    expect(
      canUserActOnStep(
        { isActive: true, roleId: "role-tn", departmentId: "dept-dev" },
        sameDeptStep
      )
    ).toBe(true);
  });

  it("rejects manager from a different department for SAME_DEPARTMENT scope", () => {
    expect(
      canUserActOnStep(
        { isActive: true, roleId: "role-tn", departmentId: "dept-hr" },
        sameDeptStep
      )
    ).toBe(false);
  });

  it("allows COMPANY_WIDE approver regardless of department", () => {
    expect(
      canUserActOnStep(
        { isActive: true, roleId: "role-gd", departmentId: "dept-exec" },
        companyWideStep
      )
    ).toBe(true);
  });

  it("rejects inactive users even when role and department match", () => {
    expect(
      canUserActOnStep(
        { isActive: false, roleId: "role-tn", departmentId: "dept-dev" },
        sameDeptStep
      )
    ).toBe(false);
  });
});

describe("resolveOverrideTargetStep", () => {
  it("allows TP in the same department to override a stalled TN step", () => {
    const tpDev = makeActor({
      id: "user-tp-dev",
      roleId: "role-tp",
      departmentId: "dept-dev",
      code: "TP",
      name: "Trưởng phòng",
      level: 3,
    });

    const ctx = resolveOverrideTargetStep(tpDev, "user-nv-dev", makeSteps("dept-dev"));
    expect(ctx).not.toBeNull();
    expect(ctx?.targetStep.id).toBe("step-2");
    expect(ctx?.skippedSteps.map((s) => s.id)).toEqual(["step-1"]);
    expect(ctx?.isTargetFinal).toBe(false);
  });

  it("blocks TP from another department from overriding", () => {
    const tpHr = makeActor({
      id: "user-tp-hr",
      roleId: "role-tp",
      departmentId: "dept-hr",
      code: "TP",
      name: "Trưởng phòng",
      level: 3,
    });

    const ctx = resolveOverrideTargetStep(tpHr, "user-nv-dev", makeSteps("dept-dev"));
    expect(ctx).toBeNull();
  });

  it("allows GD to override all lower steps and marks target as final", () => {
    const gd = makeActor({
      id: "user-gd",
      roleId: "role-gd",
      departmentId: "dept-exec",
      code: "GD",
      name: "Giám đốc",
      level: 5,
    });

    const ctx = resolveOverrideTargetStep(gd, "user-nv-dev", makeSteps("dept-dev"));
    expect(ctx).not.toBeNull();
    expect(ctx?.targetStep.id).toBe("step-4");
    expect(ctx?.skippedSteps.map((s) => s.id)).toEqual([
      "step-1",
      "step-2",
      "step-3",
    ]);
    expect(ctx?.isTargetFinal).toBe(true);
  });

  it("returns null for the direct approver of the current step (normal flow applies)", () => {
    const tnDev = makeActor({
      id: "user-tn-dev",
      roleId: "role-tn",
      departmentId: "dept-dev",
      code: "TN",
      name: "Trưởng nhóm",
      level: 2,
    });

    expect(
      resolveOverrideTargetStep(tnDev, "user-nv-dev", makeSteps("dept-dev"))
    ).toBeNull();
  });

  it("blocks requester from self-overriding an intermediate step", () => {
    const tpSelf = makeActor({
      id: "user-tp-dev",
      roleId: "role-tp",
      departmentId: "dept-dev",
      code: "TP",
      name: "Trưởng phòng",
      level: 3,
    });

    expect(
      resolveOverrideTargetStep(tpSelf, "user-tp-dev", makeSteps("dept-dev"))
    ).toBeNull();
  });

  it("returns null for inactive higher-level managers", () => {
    const inactiveGd = makeActor({
      id: "user-gd",
      isActive: false,
      roleId: "role-gd",
      departmentId: "dept-exec",
      code: "GD",
      name: "Giám đốc",
      level: 5,
    });

    expect(
      resolveOverrideTargetStep(inactiveGd, "user-nv-dev", makeSteps("dept-dev"))
    ).toBeNull();
  });
});
