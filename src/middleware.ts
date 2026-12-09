import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth-token";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const rawToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(rawToken);

  if (pathname === "/login") {
    if (session) {
      const target = session.roleCode === "NV" ? "/requests" : "/approvals";
      return NextResponse.redirect(new URL(target, request.url));
    }
    return NextResponse.next();
  }

  // Bảo vệ toàn bộ các trang nội bộ
  if (!session) {
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  // Chặn Nhân viên (NV) truy cập thẳng trang Phê duyệt
  if (pathname.startsWith("/approvals") && session.roleCode === "NV") {
    return NextResponse.redirect(new URL("/requests", request.url));
  }

  // Chỉ Ban Giám đốc (PGD, GD) mới được truy cập trang Giám sát toàn công ty
  if (
    pathname.startsWith("/monitor") &&
    session.roleCode !== "PGD" &&
    session.roleCode !== "GD"
  ) {
    const fallback = session.roleCode === "NV" ? "/requests" : "/approvals";
    return NextResponse.redirect(new URL(fallback, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login", "/requests/:path*", "/approvals/:path*", "/monitor/:path*"],
};
