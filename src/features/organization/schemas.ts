import { z } from "zod";

const CODE_REGEX = /^[A-Z0-9_-]{2,20}$/;

export const createDepartmentSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(
      CODE_REGEX,
      "Mã phòng ban gồm 2–20 ký tự chữ in hoa, số, gạch ngang hoặc gạch dưới."
    ),
  name: z
    .string()
    .trim()
    .min(2, "Tên phòng ban tối thiểu 2 ký tự.")
    .max(100, "Tên phòng ban tối đa 100 ký tự."),
  parentId: z.string().trim().optional().nullable(),
});

export const updateDepartmentSchema = z.object({
  id: z.string().min(1),
  name: z
    .string()
    .trim()
    .min(2, "Tên phòng ban tối thiểu 2 ký tự.")
    .max(100, "Tên phòng ban tối đa 100 ký tự."),
  parentId: z.string().trim().optional().nullable(),
});

export const createRoleSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(
      CODE_REGEX,
      "Mã chức vụ gồm 2–20 ký tự chữ in hoa, số, gạch ngang hoặc gạch dưới."
    ),
  name: z
    .string()
    .trim()
    .min(2, "Tên chức vụ tối thiểu 2 ký tự.")
    .max(100, "Tên chức vụ tối đa 100 ký tự."),
  level: z.coerce
    .number()
    .int("Cấp bậc phải là số nguyên.")
    .min(1, "Cấp bậc tối thiểu là 1.")
    .max(99, "Cấp bậc tối đa là 99."),
  description: z.string().trim().max(250).optional().nullable(),
});

export const updateRoleSchema = z.object({
  id: z.string().min(1),
  name: z
    .string()
    .trim()
    .min(2, "Tên chức vụ tối thiểu 2 ký tự.")
    .max(100, "Tên chức vụ tối đa 100 ký tự."),
  level: z.coerce
    .number()
    .int("Cấp bậc phải là số nguyên.")
    .min(0, "Cấp bậc tối thiểu là 0.")
    .max(99, "Cấp bậc tối đa là 99."),
  description: z.string().trim().max(250).optional().nullable(),
});

export const createUserSchema = z.object({
  employeeCode: z
    .string()
    .trim()
    .min(2, "Mã nhân viên tối thiểu 2 ký tự.")
    .max(20, "Mã nhân viên tối đa 20 ký tự."),
  name: z
    .string()
    .trim()
    .min(2, "Họ tên tối thiểu 2 ký tự.")
    .max(100, "Họ tên tối đa 100 ký tự."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Định dạng email không hợp lệ."),
  password: z
    .string()
    .min(6, "Mật khẩu ban đầu tối thiểu 6 ký tự.")
    .max(100, "Mật khẩu tối đa 100 ký tự."),
  departmentId: z.string().min(1, "Vui lòng chọn phòng ban."),
  roleId: z.string().min(1, "Vui lòng chọn chức vụ."),
});

export const updateUserAssignmentSchema = z.object({
  userId: z.string().min(1),
  name: z
    .string()
    .trim()
    .min(2, "Họ tên tối thiểu 2 ký tự.")
    .max(100, "Họ tên tối đa 100 ký tự."),
  departmentId: z.string().min(1, "Vui lòng chọn phòng ban."),
  roleId: z.string().min(1, "Vui lòng chọn chức vụ."),
});

export const toggleUserActiveSchema = z.object({
  userId: z.string().min(1),
  isActive: z.boolean(),
});

export const resetUserPasswordSchema = z.object({
  userId: z.string().min(1),
  newPassword: z
    .string()
    .min(6, "Mật khẩu mới tối thiểu 6 ký tự.")
    .max(100, "Mật khẩu mới tối đa 100 ký tự."),
});
