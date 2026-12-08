"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import {
  SESSION_COOKIE_NAME,
  SESSION_DURATION_SECONDS,
  signSessionToken,
} from "@/lib/auth-token";
import { DEMO_USER_COOKIE } from "@/lib/session";
import { ROLE_CODES } from "@/features/organization/types";
import type { ActionResult } from "@/features/organization/actions";

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập email đăng nhập.")
    .email("Định dạng email không hợp lệ."),
  password: z.string().min(1, "Vui lòng nhập mật khẩu."),
});

export async function loginAction(input: {
  email: string;
  password: string;
}): Promise<ActionResult<{ redirectTo: string }>> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Thông tin đăng nhập chưa hợp lệ.",
    };
  }

  const normalizedEmail = parsed.data.email.toLowerCase();

  try {
    const user = await db.user.findUnique({
      where: { email: normalizedEmail },
      include: {
        role: true,
        department: true,
      },
    });

    if (!user || !user.isActive || !user.passwordHash) {
      return {
        success: false,
        error: "Email hoặc mật khẩu không chính xác.",
      };
    }

    const isPasswordMatch = await bcrypt.compare(
      parsed.data.password,
      user.passwordHash
    );

    if (!isPasswordMatch) {
      return {
        success: false,
        error: "Email hoặc mật khẩu không chính xác.",
      };
    }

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
    cookieStore.delete(DEMO_USER_COOKIE);

    revalidatePath("/", "layout");

    const redirectTo =
      user.role.code === ROLE_CODES.EMPLOYEE ? "/requests" : "/approvals";

    return {
      success: true,
      message: `Chào mừng ${user.name} (${user.role.name})`,
      data: { redirectTo },
    };
  } catch (error) {
    console.error("Lỗi khi đăng nhập:", error);
    return {
      success: false,
      error: "Không thể kết nối cơ sở dữ liệu lúc này. Vui lòng thử lại.",
    };
  }
}

export async function logoutAction(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
  cookieStore.delete(DEMO_USER_COOKIE);
  revalidatePath("/", "layout");
  redirect("/login");
}
