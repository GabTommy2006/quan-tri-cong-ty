import type { Prisma } from "@prisma/client";

export const ROLE_CODES = {
  ADMIN: "ADMIN",
  EMPLOYEE: "NV",
  TEAM_LEAD: "TN",
  DEPT_HEAD: "TP",
  VICE_DIRECTOR: "PGD",
  DIRECTOR: "GD",
} as const;

export const SYSTEM_ROLE_CODES = new Set<string>(Object.values(ROLE_CODES));

export const TOP_PRIVILEGED_ROLE_CODES = new Set<string>([
  ROLE_CODES.ADMIN,
  ROLE_CODES.DIRECTOR,
]);

export type SystemRoleCode = (typeof ROLE_CODES)[keyof typeof ROLE_CODES];

export type UserWithOrgContext = Prisma.UserGetPayload<{
  include: {
    role: true;
    department: true;
  };
}>;
