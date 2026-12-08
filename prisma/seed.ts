import { ApproverScope, PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const DEFAULT_PASSWORD = "123456";

async function main() {
  console.log("Bắt đầu khởi tạo dữ liệu mẫu (Seed)...");

  // 1. Khởi tạo 5 Chức vụ (Roles) từ Nhân viên -> Giám đốc
  const rolesData = [
    { code: "NV", name: "Nhân viên", level: 1, description: "Nhân viên chuyên môn" },
    { code: "TN", name: "Trưởng nhóm", level: 2, description: "Quản lý trực tiếp cấp nhóm" },
    { code: "TP", name: "Trưởng phòng", level: 3, description: "Trưởng bộ phận / phòng ban" },
    { code: "PGD", name: "Phó Giám đốc", level: 4, description: "Ban điều hành cấp công ty" },
    { code: "GD", name: "Giám đốc", level: 5, description: "Cấp phê duyệt cuối cùng" },
  ];

  const rolesMap: Record<string, string> = {};
  for (const r of rolesData) {
    const role = await prisma.role.upsert({
      where: { code: r.code },
      update: { name: r.name, level: r.level, description: r.description },
      create: r,
    });
    rolesMap[r.code] = role.id;
  }

  // 2. Khởi tạo Phòng ban (Ban Giám đốc, Phòng Kỹ thuật, Phòng Hành chính - Nhân sự)
  const bodDept = await prisma.department.upsert({
    where: { code: "BOD" },
    update: { name: "Ban Giám đốc" },
    create: { code: "BOD", name: "Ban Giám đốc" },
  });

  const techDept = await prisma.department.upsert({
    where: { code: "TECH" },
    update: { name: "Phòng Kỹ thuật", parentId: bodDept.id },
    create: { code: "TECH", name: "Phòng Kỹ thuật", parentId: bodDept.id },
  });

  const hrDept = await prisma.department.upsert({
    where: { code: "HR" },
    update: { name: "Phòng Hành chính - Nhân sự", parentId: bodDept.id },
    create: { code: "HR", name: "Phòng Hành chính - Nhân sự", parentId: bodDept.id },
  });

  // 3. Khởi tạo Nhân sự mẫu (Đủ 5 mắt xích: NV -> TN -> TP -> PGĐ -> GĐ)
  const usersData = [
    {
      employeeCode: "NV001",
      name: "Nguyễn Văn An",
      email: "an.nv@congty.local",
      departmentId: techDept.id,
      roleId: rolesMap.NV,
    },
    {
      employeeCode: "TN001",
      name: "Trần Minh Tuấn",
      email: "tuan.tm@congty.local",
      departmentId: techDept.id,
      roleId: rolesMap.TN,
    },
    {
      employeeCode: "TP001",
      name: "Lê Hoàng Nam",
      email: "nam.lh@congty.local",
      departmentId: techDept.id,
      roleId: rolesMap.TP,
    },
    {
      employeeCode: "PGD01",
      name: "Phạm Thu Hà",
      email: "ha.pt@congty.local",
      departmentId: bodDept.id,
      roleId: rolesMap.PGD,
    },
    {
      employeeCode: "GD001",
      name: "Võ Quốc Giám",
      email: "giam.vq@congty.local",
      departmentId: bodDept.id,
      roleId: rolesMap.GD,
    },
    // Nhân sự phòng Hành chính - Nhân sự (để kiểm chứng phân quyền theo phòng ban)
    {
      employeeCode: "NV002",
      name: "Đỗ Mai Linh",
      email: "linh.dm@congty.local",
      departmentId: hrDept.id,
      roleId: rolesMap.NV,
    },
    {
      employeeCode: "TN002",
      name: "Hoàng Gia Bảo",
      email: "bao.hg@congty.local",
      departmentId: hrDept.id,
      roleId: rolesMap.TN,
    },
    {
      employeeCode: "TP002",
      name: "Ngô Thanh Tâm",
      email: "tam.nt@congty.local",
      departmentId: hrDept.id,
      roleId: rolesMap.TP,
    },
  ];

  const defaultPasswordHash = await bcrypt.hash(DEFAULT_PASSWORD, 10);

  for (const u of usersData) {
    await prisma.user.upsert({
      where: { employeeCode: u.employeeCode },
      update: {
        name: u.name,
        email: u.email,
        passwordHash: defaultPasswordHash,
        departmentId: u.departmentId,
        roleId: u.roleId,
        isActive: true,
      },
      create: {
        ...u,
        passwordHash: defaultPasswordHash,
      },
    });
  }

  // 4. Khởi tạo Quy trình xin nghỉ phép cố định 4 cấp (Phase 1)
  const workflow = await prisma.workflow.upsert({
    where: {
      code_version: {
        code: "LEAVE_REQUEST",
        version: 1,
      },
    },
    update: {
      name: "Quy trình phê duyệt nghỉ phép tiêu chuẩn (4 cấp)",
      description: "Luồng cố định Phase 1: Trưởng nhóm -> Trưởng phòng -> Phó Giám đốc -> Giám đốc",
      isActive: true,
    },
    create: {
      code: "LEAVE_REQUEST",
      version: 1,
      name: "Quy trình phê duyệt nghỉ phép tiêu chuẩn (4 cấp)",
      description: "Luồng cố định Phase 1: Trưởng nhóm -> Trưởng phòng -> Phó Giám đốc -> Giám đốc",
      isActive: true,
    },
  });

  const fixedSteps = [
    {
      stepOrder: 1,
      name: "Trưởng nhóm xem xét",
      approverRoleId: rolesMap.TN,
      scope: ApproverScope.SAME_DEPARTMENT,
    },
    {
      stepOrder: 2,
      name: "Trưởng phòng xác nhận",
      approverRoleId: rolesMap.TP,
      scope: ApproverScope.SAME_DEPARTMENT,
    },
    {
      stepOrder: 3,
      name: "Phó Giám đốc thẩm định",
      approverRoleId: rolesMap.PGD,
      scope: ApproverScope.COMPANY_WIDE,
    },
    {
      stepOrder: 4,
      name: "Giám đốc phê duyệt",
      approverRoleId: rolesMap.GD,
      scope: ApproverScope.COMPANY_WIDE,
    },
  ];

  for (const step of fixedSteps) {
    await prisma.workflowStep.upsert({
      where: {
        workflowId_stepOrder: {
          workflowId: workflow.id,
          stepOrder: step.stepOrder,
        },
      },
      update: {
        name: step.name,
        approverRoleId: step.approverRoleId,
        scope: step.scope,
      },
      create: {
        workflowId: workflow.id,
        ...step,
      },
    });
  }

  console.log("Seed hoàn tất:");
  console.log(`- ${rolesData.length} chức vụ (NV, TN, TP, PGD, GD)`);
  console.log("- 3 phòng ban (BOD, TECH, HR)");
  console.log(`- ${usersData.length} nhân sự mẫu (mật khẩu mặc định: ${DEFAULT_PASSWORD})`);
  console.log(`- Quy trình ${workflow.code} v${workflow.version} với ${fixedSteps.length} bước duyệt`);
}

main()
  .catch((error) => {
    console.error("Lỗi khi chạy seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
