import type { Prisma } from "@prisma/client";

export const BOD_DEPARTMENT_CODE = "BOD";

export const ROLE_CODES = {
  ADMIN: "ADMIN",
  EMPLOYEE: "NV",
  TEAM_LEAD: "TN",
  DEPT_HEAD: "TP",
  VICE_DIRECTOR: "PGD",
  DIRECTOR: "GD",
} as const;

export const SYSTEM_ROLE_CODES = new Set<string>(Object.values(ROLE_CODES));

export const LOCKED_ROLE_CODES = new Set<string>([
  ROLE_CODES.ADMIN,
  ROLE_CODES.VICE_DIRECTOR,
  ROLE_CODES.DIRECTOR,
]);

export const BOD_ROLE_CODES = new Set<string>([
  ROLE_CODES.VICE_DIRECTOR,
  ROLE_CODES.DIRECTOR,
]);

export const TOP_PRIVILEGED_ROLE_CODES = new Set<string>([
  ROLE_CODES.ADMIN,
  ROLE_CODES.VICE_DIRECTOR,
  ROLE_CODES.DIRECTOR,
]);

export type SystemRoleCode = (typeof ROLE_CODES)[keyof typeof ROLE_CODES];

export type GenderCode = "MALE" | "FEMALE";

export const SAFE_USER_WITH_ORG_SELECT = {
  id: true,
  employeeCode: true,
  name: true,
  email: true,
  phone: true,
  gender: true,
  dateOfBirth: true,
  placeOfBirth: true,
  hometown: true,
  residenceAddress: true,
  avatarUrl: true,
  annualLeaveQuota: true,
  isActive: true,
  departmentId: true,
  roleId: true,
  createdAt: true,
  updatedAt: true,
  role: true,
  department: true,
} as const satisfies Prisma.UserSelect;

export type UserWithOrgContext = Prisma.UserGetPayload<{
  select: typeof SAFE_USER_WITH_ORG_SELECT;
}>;
