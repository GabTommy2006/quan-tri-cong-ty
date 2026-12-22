import type { Prisma } from "@prisma/client";

export const ROLE_CODES = {
  ADMIN: "ADMIN",
  EMPLOYEE: "NV",
  TEAM_LEAD: "TN",
  DEPT_HEAD: "TP",
  VICE_DIRECTOR: "PGD",
  DIRECTOR: "GD",
} as const;

export type SystemRoleCode = (typeof ROLE_CODES)[keyof typeof ROLE_CODES];

export type UserWithOrgContext = Prisma.UserGetPayload<{
  include: {
    role: true;
    department: true;
  };
}>;
