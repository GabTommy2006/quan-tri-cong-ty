import { Layers } from "lucide-react";
import { getCurrentUser } from "@/lib/session";
import { getAllActiveUsers } from "@/features/organization/server/queries";
import { UserSwitcher } from "@/features/organization/components/UserSwitcher";
import { getPendingApprovalCountForUser } from "@/features/leave-requests/server/queries";
import { DashboardNav } from "@/components/layout/DashboardNav";
import { DatabaseSetupNotice } from "@/components/layout/DatabaseSetupNotice";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let currentUser = null;
  let pendingApprovalCount = 0;
  let allUsers: Awaited<ReturnType<typeof getAllActiveUsers>> = [];

  try {
    const [resolvedUser, activeUsers] = await Promise.all([
      getCurrentUser(),
      getAllActiveUsers(),
    ]);
    currentUser = resolvedUser;
    allUsers = activeUsers;

    if (currentUser) {
      pendingApprovalCount = await getPendingApprovalCountForUser(currentUser);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return <DatabaseSetupNotice reason="CONNECTION_FAILED" detail={message} />;
  }

  if (!currentUser) {
    return <DatabaseSetupNotice reason="EMPTY_SEED" />;
  }

  return (
    <div className="min-h-screen lg:flex">
      {/* Thanh Sidebar rộng, cố định sát mép trái */}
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
            <DashboardNav pendingApprovalCount={pendingApprovalCount} />
            <div className="lg:hidden">
              <UserSwitcher
                currentUser={currentUser}
                users={allUsers}
                compact
              />
            </div>
          </div>
        </div>

        {/* Thẻ chuyển đổi nhanh nhân sự ở đáy Sidebar (Desktop) */}
        <div className="hidden lg:block">
          <UserSwitcher currentUser={currentUser} users={allUsers} />
        </div>
      </aside>

      {/* Khu vực nội dung chính */}
      <main className="flex-1 px-5 py-7 sm:px-8 lg:ml-72 lg:px-12 lg:py-10">
        <div className="mx-auto max-w-7xl">{children}</div>
      </main>
    </div>
  );
}
