"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { verifyLoginCredentials } from "./server/credentials";
import { getUserPreferences } from "@/lib/preferences";
import { getDefaultLandingRoute, requireCurrentUser } from "@/lib/session";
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
