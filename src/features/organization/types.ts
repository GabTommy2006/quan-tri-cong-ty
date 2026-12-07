export const ROLE_CODES = {
  EMPLOYEE: "NV",
  TEAM_LEAD: "TN",
  DEPT_HEAD: "TP",
  VICE_DIRECTOR: "PGD",
  DIRECTOR: "GD",
} as const;

export type SystemRoleCode = (typeof ROLE_CODES)[keyof typeof ROLE_CODES];
