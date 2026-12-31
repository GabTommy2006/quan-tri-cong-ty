"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { AdminChangeType } from "@prisma/client";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { notifySystemAdminsSafe } from "@/features/notifications/server/service";
import { verifyLoginCredentials } from "./server/credentials";
import { getUserPreferences } from "@/lib/preferences";
import {
  getDefaultLandingRoute,
  isSystemAdmin,
  requireCurrentUser,
} from "@/lib/session";
import { BOD_ROLE_CODES } from "@/features/organization/types";
import {
  SESSION_COOKIE_NAME,
  SESSION_DURATION_SECONDS,
  signSessionToken,
} from "@/lib/auth-token";
import type { ActionResult } from "@/lib/action-result";

const loginSchema = z.object({
  email: z.string().trim().min(1).email(),
  password: z.string().min(1),
});

export async function loginAction(input: {
  email: string;
  password: string;
}): Promise<ActionResult<{ redirectTo: string }>> {
  const { lang } = await getUserPreferences();
  const isEn = lang === "en";

  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: isEn
        ? "Please enter a valid work email and password."
        : "Vui lòng nhập đúng định dạng email và mật khẩu.",
    };
  }

  try {
    const verification = await verifyLoginCredentials(
      parsed.data.email,
      parsed.data.password
    );

    if (verification.status === "LOCKED") {
      return {
        success: false,
        error: isEn
          ? `Too many failed sign-in attempts. Please wait about ${verification.retryAfterMinutes} minute(s) before trying again.`
          : `Tài khoản tạm thời bị khóa đăng nhập do nhập sai nhiều lần. Vui lòng thử lại sau khoảng ${verification.retryAfterMinutes} phút.`,
      };
    }

    if (verification.status !== "OK") {
      return {
        success: false,
        error: isEn
          ? "Invalid email or password."
          : "Email hoặc mật khẩu không chính xác.",
      };
    }

    const { user } = verification;

    const token = await signSessionToken({
      userId: user.id,
      roleCode: user.role.code,
    });

    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_DURATION_SECONDS,
    });

    revalidatePath("/", "layout");

    const redirectTo = getDefaultLandingRoute(user);

    return {
      success: true,
      message: isEn
        ? `Welcome back, ${user.name}`
        : `Chào mừng ${user.name} (${user.role.name})`,
      data: { redirectTo },
    };
  } catch (error) {
    console.error("Lỗi khi đăng nhập:", error);
    return {
      success: false,
      error: isEn
        ? "Unable to connect to the database right now. Please try again."
        : "Không thể kết nối cơ sở dữ liệu lúc này. Vui lòng thử lại.",
    };
  }
}

export async function logoutAction(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
  revalidatePath("/", "layout");
  redirect("/login");
}

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Vui lòng nhập mật khẩu hiện tại."),
  newPassword: z
    .string()
    .min(6, "Mật khẩu mới tối thiểu 6 ký tự.")
    .max(100, "Mật khẩu mới tối đa 100 ký tự."),
});

export async function changePasswordAction(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<ActionResult> {
  const { lang } = await getUserPreferences();
  const isEn = lang === "en";

  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: isEn
        ? "Please enter your current password and a new password (min 6 characters)."
        : (parsed.error.issues[0]?.message ?? "Thông tin mật khẩu chưa hợp lệ."),
    };
  }

  if (parsed.data.currentPassword === parsed.data.newPassword) {
    return {
      success: false,
      error: isEn
        ? "New password must be different from your current password."
        : "Mật khẩu mới phải khác mật khẩu hiện tại.",
    };
  }

  try {
    const actor = await requireCurrentUser();
    const record = await db.user.findUnique({
      where: { id: actor.id },
      select: { passwordHash: true },
    });

    if (!record?.passwordHash) {
      return {
        success: false,
        error: isEn ? "Account not found." : "Không tìm thấy tài khoản.",
      };
    }

    const matches = await bcrypt.compare(
      parsed.data.currentPassword,
      record.passwordHash
    );
    if (!matches) {
      return {
        success: false,
        error: isEn
          ? "Current password is incorrect."
          : "Mật khẩu hiện tại không chính xác.",
      };
    }

    const nextHash = await bcrypt.hash(parsed.data.newPassword, 10);

    if (isSystemAdmin(actor)) {
      await db.user.update({
        where: { id: actor.id },
        data: { passwordHash: nextHash },
      });

      return {
        success: true,
        message: isEn
          ? "Password updated successfully."
          : "Đã đổi mật khẩu thành công.",
      };
    }

    const pwSummary = `Yêu cầu đổi mật khẩu tài khoản: ${actor.name} (${actor.employeeCode})`;
    await db.adminChangeRequest.create({
      data: {
        requesterId: actor.id,
        changeType: AdminChangeType.RESET_USER_PASSWORD,
        summary: pwSummary,
        payload: {
          userId: actor.id,
          passwordHash: nextHash,
        },
      },
    });

    await notifySystemAdminsSafe({
      requesterName: actor.name,
      summary: pwSummary,
    });

    revalidatePath("/admin/approvals");
    return {
      success: true,
      message: isEn
        ? "Password change request submitted. Waiting for System Admin approval."
        : "Đã gửi yêu cầu đổi mật khẩu. Mật khẩu mới sẽ có hiệu lực sau khi Quản trị hệ thống (ADMIN) phê duyệt.",
    };
  } catch (error) {
    console.error("Lỗi đổi mật khẩu:", error);
    return {
      success: false,
      error: isEn
        ? "Unable to update password right now."
        : "Không thể đổi mật khẩu lúc này. Vui lòng thử lại.",
    };
  }
}

const myProfileUpdateSchema = z.object({
  phone: z
    .string()
    .trim()
    .max(20, "Số điện thoại tối đa 20 ký tự.")
    .refine(
      (val) => {
        if (!val) return true;
        return /^[0-9+\-.\s()]{8,20}$/.test(val);
      },
      { message: "Số điện thoại không hợp lệ (gồm 8–20 chữ số)." }
    )
    .optional()
    .nullable(),
  gender: z
    .union([z.enum(["MALE", "FEMALE"]), z.literal("")])
    .optional()
    .nullable(),
  dateOfBirth: z
    .string()
    .trim()
    .refine(
      (val) => {
        if (!val) return true;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
        const d = new Date(`${val}T00:00:00.000Z`);
        return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === val;
      },
      { message: "Ngày sinh không hợp lệ." }
    )
    .optional()
    .nullable(),
  placeOfBirth: z.string().trim().max(120).optional().nullable(),
  hometown: z.string().trim().max(120).optional().nullable(),
  residenceAddress: z.string().trim().max(250).optional().nullable(),
  avatarUrl: z
    .string()
    .refine(
      (val) =>
        val.startsWith("data:image/jpeg;base64,") ||
        val.startsWith("data:image/png;base64,") ||
        val.startsWith("data:image/webp;base64,"),
      { message: "Định dạng ảnh đại diện không hợp lệ (chỉ hỗ trợ JPG, PNG, WebP)." }
    )
    .refine((val) => val.length <= 260_000, {
      message: "Ảnh đại diện sau khi nén quá lớn. Vui lòng chọn ảnh khác.",
    })
    .optional()
    .nullable(),
});

export async function submitMyProfileUpdateAction(input: {
  phone?: string | null;
  gender?: string | null;
  dateOfBirth?: string | null;
  placeOfBirth?: string | null;
  hometown?: string | null;
  residenceAddress?: string | null;
  avatarUrl?: string | null;
}): Promise<ActionResult> {
  const { lang } = await getUserPreferences();
  const isEn = lang === "en";

  const parsed = myProfileUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: isEn
        ? "Invalid profile details or avatar image."
        : (parsed.error.issues[0]?.message ?? "Thông tin hồ sơ chưa hợp lệ."),
    };
  }

  try {
    const actor = await requireCurrentUser();
    const isBod = BOD_ROLE_CODES.has(actor.role.code);

    const hasProfileTextChange =
      parsed.data.phone !== undefined ||
      parsed.data.gender !== undefined ||
      parsed.data.dateOfBirth !== undefined ||
      parsed.data.placeOfBirth !== undefined ||
      parsed.data.hometown !== undefined ||
      parsed.data.residenceAddress !== undefined;

    if (isBod && hasProfileTextChange) {
      return {
        success: false,
        error: isEn
          ? "Board of Directors personal details can only be modified by System Admin."
          : "Thông tin cá nhân của Ban Giám đốc chỉ do Quản trị hệ thống (ADMIN) cập nhật; bạn chỉ có thể gửi đề xuất đổi ảnh đại diện.",
      };
    }

    const payload: Record<string, string | null> = {};
    const changedLabels: string[] = [];

    if (!isBod && parsed.data.phone !== undefined) {
      payload.phone = parsed.data.phone || null;
      changedLabels.push("Số điện thoại");
    }
    if (!isBod && parsed.data.gender !== undefined) {
      payload.gender = parsed.data.gender || null;
      changedLabels.push("Giới tính");
    }
    if (!isBod && parsed.data.dateOfBirth !== undefined) {
      payload.dateOfBirth = parsed.data.dateOfBirth || null;
      changedLabels.push("Ngày sinh");
    }
    if (!isBod && parsed.data.placeOfBirth !== undefined) {
      payload.placeOfBirth = parsed.data.placeOfBirth || null;
      changedLabels.push("Nơi sinh");
    }
    if (!isBod && parsed.data.hometown !== undefined) {
      payload.hometown = parsed.data.hometown || null;
      changedLabels.push("Quê quán");
    }
    if (!isBod && parsed.data.residenceAddress !== undefined) {
      payload.residenceAddress = parsed.data.residenceAddress || null;
      changedLabels.push("Nơi cư trú");
    }
    if (parsed.data.avatarUrl !== undefined) {
      payload.avatarUrl = parsed.data.avatarUrl;
      changedLabels.push("Ảnh đại diện");
    }

    if (changedLabels.length === 0) {
      return {
        success: false,
        error: isEn
          ? "No changes detected."
          : "Bạn chưa thay đổi thông tin nào.",
      };
    }

    // ADMIN tự cập nhật trực tiếp
    if (isSystemAdmin(actor)) {
      await db.user.update({
        where: { id: actor.id },
        data: {
          ...(payload.phone !== undefined ? { phone: payload.phone } : {}),
          ...(payload.gender !== undefined ? { gender: payload.gender } : {}),
          ...(payload.dateOfBirth !== undefined
            ? {
                dateOfBirth: payload.dateOfBirth
                  ? new Date(`${payload.dateOfBirth}T00:00:00.000Z`)
                  : null,
              }
            : {}),
          ...(payload.placeOfBirth !== undefined
            ? { placeOfBirth: payload.placeOfBirth }
            : {}),
          ...(payload.hometown !== undefined
            ? { hometown: payload.hometown }
            : {}),
          ...(payload.residenceAddress !== undefined
            ? { residenceAddress: payload.residenceAddress }
            : {}),
          ...(payload.avatarUrl !== undefined
            ? { avatarUrl: payload.avatarUrl }
            : {}),
        },
      });

      revalidatePath("/", "layout");
      revalidatePath("/admin/organization");
      return {
        success: true,
        message: isEn
          ? "Profile updated successfully."
          : "Đã cập nhật hồ sơ cá nhân thành công.",
      };
    }

    // Nhân sự khác (NV, TN, TP, PGĐ, GĐ) gửi đề xuất chờ ADMIN duyệt
    const profileSummary = `Cập nhật hồ sơ cá nhân (${actor.name} · ${actor.employeeCode}): ${changedLabels.join(", ")}`;
    await db.adminChangeRequest.create({
      data: {
        requesterId: actor.id,
        changeType: AdminChangeType.UPDATE_MY_PROFILE,
        summary: profileSummary,
        payload: {
          userId: actor.id,
          ...payload,
        },
      },
    });

    await notifySystemAdminsSafe({
      requesterName: actor.name,
      summary: profileSummary,
    });

    revalidatePath("/", "layout");
    revalidatePath("/admin/approvals");

    return {
      success: true,
      message: isEn
        ? "Profile update submitted. Waiting for System Admin approval to take effect."
        : "Đã gửi đề xuất cập nhật hồ sơ cá nhân. Thay đổi sẽ hiển thị đồng bộ sau khi Quản trị hệ thống (ADMIN) phê duyệt.",
    };
  } catch (error) {
    console.error("Lỗi cập nhật hồ sơ cá nhân:", error);
    return {
      success: false,
      error: isEn
        ? "Unable to submit profile update right now."
        : "Không thể gửi yêu cầu cập nhật hồ sơ lúc này.",
    };
  }
}
