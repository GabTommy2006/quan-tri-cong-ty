import { redirect } from "next/navigation";
import { Layers } from "lucide-react";
import { canUserApproveRequests, getCurrentUser } from "@/lib/session";
import { getPendingApprovalCountForUser } from "@/features/leave-requests/server/queries";
import { LogoutButton } from "@/features/auth/components/LogoutButton";
import { DashboardNav } from "@/components/layout/DashboardNav";
import { DatabaseSetupNotice } from "@/components/layout/DatabaseSetupNotice";

export const dynamic = "force-dynamic";

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let currentUser = null;
  let pendingApprovalCount = 0;

  try {
    currentUser = await getCurrentUser();
    if (currentUser && canUserApproveRequests(currentUser)) {
      pendingApprovalCount = await getPendingApprovalCountForUser(currentUser);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return <DatabaseSetupNotice reason="CONNECTION_FAILED" detail={message} />;
  }

  if (!currentUser) {
    redirect("/login");
  }

  const canApprove = canUserApproveRequests(currentUser);

  return (
    <div className="min-h-screen lg:flex">
      {/* Thanh Sidebar cố định sát mép trái */}
      <aside className="sticky top-0 z-30 flex flex-col justify-between border-b border-slate-200/70 bg-white/75 px-5 py-4 backdrop-blur-2xl lg:fixed lg:inset-y-0 lg:left-0 lg:w-72 lg:border-b-0 lg:border-r lg:px-6 lg:py-7">
        <div className="flex items-center justify-between gap-4 lg:block lg:space-y-9">
          <div className="flex items-center gap-3.5 px-1">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-md shadow-slate-900/15">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight text-slate-950">
                WorkFlow
              </p>
              <p className="text-xs font-medium text-slate-500">
                Cổng nội bộ
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 lg:block">
            <DashboardNav
              canApprove={canApprove}
              pendingApprovalCount={pendingApprovalCount}
            />
            <div className="lg:hidden">
              <LogoutButton compact />
            </div>
          </div>
        </div>

        {/* Thẻ tài khoản đang đăng nhập & nút Đăng xuất (Desktop) */}
        <div className="hidden lg:block">
          <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white/90 p-4 shadow-sm">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white">
                {getInitials(currentUser.name)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-bold text-slate-950">
                  {currentUser.name}
                </p>
                <p className="tabular-nums mt-0.5 truncate text-xs font-medium text-slate-500">
                  {currentUser.employeeCode} · {currentUser.department.name}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-indigo-50/80 px-3 py-1.5 text-xs">
              <span className="text-slate-600">Chức vụ</span>
              <span className="font-bold text-indigo-700">
                {currentUser.role.name}
              </span>
            </div>

            <LogoutButton />
          </div>
        </div>
      </aside>

      {/* Khu vực nội dung chính */}
      <main className="flex-1 px-5 py-7 sm:px-8 lg:ml-72 lg:px-12 lg:py-10">
        <div className="mx-auto max-w-7xl">{children}</div>
      </main>
    </div>
  );
}
