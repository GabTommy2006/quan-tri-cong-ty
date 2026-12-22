"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { verifyLoginCredentials } from "./server/credentials";
import { getUserPreferences } from "@/lib/preferences";
import { canUserApproveRequests } from "@/lib/session";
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

    const redirectTo = canUserApproveRequests(user) ? "/approvals" : "/requests";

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
