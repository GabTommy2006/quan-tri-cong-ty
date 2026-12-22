import { ApproverScope, PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const DEFAULT_PASSWORD = "123456";
const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

function assertLocalSeed() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Không thể chạy seed dữ liệu mẫu trong môi trường production.");
  }

  for (const key of ["DATABASE_URL", "DIRECT_URL"] as const) {
    const value = process.env[key] ?? "";
    const url = URL.canParse(value) ? new URL(value) : null;
    if (
      !url ||
      (url.protocol !== "postgresql:" && url.protocol !== "postgres:") ||
      !LOOPBACK_HOSTS.has(url.hostname) ||
      [...url.searchParams.keys()].some((name) => ["host", "hostaddr"].includes(name.toLowerCase()))
    ) {
      throw new Error(`${key} phải trỏ đến PostgreSQL cục bộ để chạy seed dữ liệu mẫu.`);
    }
  }
}

async function main() {
  assertLocalSeed();
  console.log("Bắt đầu khởi tạo dữ liệu mẫu (Seed)...");

  // 1. Khởi tạo Chức vụ (Roles): Quản trị hệ thống (ADMIN) + 5 cấp duyệt từ Nhân viên -> Giám đốc
  const rolesData = [
    { code: "ADMIN", name: "Quản trị hệ thống", level: 0, description: "Quản trị cơ cấu tổ chức, nhân sự và quy trình" },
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

  // Đồng bộ mã cũ (PGD01 -> PGĐ001, GD001 -> GĐ001) để không làm mất lịch sử đơn cũ
  await prisma.user.updateMany({
    where: { employeeCode: "PGD01" },
    data: { employeeCode: "PGĐ001" },
  });
  await prisma.user.updateMany({
    where: { employeeCode: "GD001" },
    data: { employeeCode: "GĐ001" },
  });

  // 3. Khởi tạo 9 Nhân sự (Đủ 5 cấp: NV -> TN -> TP -> PGĐ -> GĐ)
  const usersData = [
    {
      employeeCode: "NV001",
      name: "Nguyễn Đức Toàn",
      email: "toan.nd@congty.local",
      departmentId: techDept.id,
      roleId: rolesMap.NV,
    },
    {
      employeeCode: "NV002",
      name: "Trần Khánh Duy",
      email: "duy.tk@congty.local",
      departmentId: hrDept.id,
      roleId: rolesMap.NV,
    },
    {
      employeeCode: "TN001",
      name: "Phạm Thùy Trúc Anh",
      email: "anh.ptt@congty.local",
      departmentId: techDept.id,
      roleId: rolesMap.TN,
    },
    {
      employeeCode: "TN002",
      name: "Võ Công Đạt",
      email: "dat.vc@congty.local",
      departmentId: hrDept.id,
      roleId: rolesMap.TN,
    },
    {
      employeeCode: "TP001",
      name: "Nguyễn Phúc Vỉnh",
      email: "vinh.np@congty.local",
      departmentId: techDept.id,
      roleId: rolesMap.TP,
    },
    {
      employeeCode: "TP002",
      name: "Nguyễn Hồng Minh Anh",
      email: "anh.nhm@congty.local",
      departmentId: hrDept.id,
      roleId: rolesMap.TP,
    },
    {
      employeeCode: "PGĐ001",
      name: "Nguyễn Lê Khánh Quỳnh",
      email: "quynh.nlk@congty.local",
      departmentId: bodDept.id,
      roleId: rolesMap.PGD,
    },
    {
      employeeCode: "PGĐ002",
      name: "Hoàng Ngô Anh Dũng",
      email: "dung.hna@congty.local",
      departmentId: bodDept.id,
      roleId: rolesMap.PGD,
    },
    {
      employeeCode: "GĐ001",
      name: "Lê Huỳnh Thảo Uyên",
      email: "uyen.lht@congty.local",
      departmentId: bodDept.id,
      roleId: rolesMap.GD,
    },
    {
      employeeCode: "ADMIN001",
      name: "Quản trị hệ thống",
      email: "admin@congty.local",
      departmentId: bodDept.id,
      roleId: rolesMap.ADMIN,
    },
  ];

  const defaultPasswordHash = await bcrypt.hash(DEFAULT_PASSWORD, 10);

  for (const u of usersData) {
    await prisma.user.upsert({
      where: { employeeCode: u.employeeCode },
      update: {
        name: u.name,
        email: u.email,
        departmentId: u.departmentId,
        roleId: u.roleId,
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
  console.log(`- ${usersData.length} nhân sự (chỉ tài khoản mới nhận mật khẩu mặc định)`);
  console.log(`- Quy trình ${workflow.code} v${workflow.version} với ${fixedSteps.length} bước duyệt`);
}

main()
  .catch((error) => {
    console.error("Lỗi khi chạy seed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
