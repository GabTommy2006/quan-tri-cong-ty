import { redirect } from "next/navigation";
import { Layers } from "lucide-react";
import {
  canUserApproveRequests,
  canUserManageOrganization,
  canUserMonitorCompany,
  getCurrentUser,
  isSystemAdmin,
} from "@/lib/session";
import { getUserPreferences } from "@/lib/preferences";
import {
  getMessages,
  translateDepartmentName,
  translateRoleName,
} from "@/lib/i18n";
import { getPendingApprovalCountForUser } from "@/features/leave-requests/server/queries";
import { LogoutButton } from "@/features/auth/components/LogoutButton";
import { ChangePasswordButton } from "@/features/auth/components/ChangePasswordButton";
import { DashboardNav } from "@/components/layout/DashboardNav";
import { PreferencesToggle } from "@/components/layout/PreferencesToggle";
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
  const { theme, lang } = await getUserPreferences();
  const t = getMessages(lang);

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
  const canMonitor = canUserMonitorCompany(currentUser);
  const canManageOrg = canUserManageOrganization(currentUser);
  const isAdmin = isSystemAdmin(currentUser);

  return (
    <div className="min-h-screen lg:flex">
      {/* Thanh Sidebar cố định sát mép trái */}
      <aside className="sticky top-0 z-30 flex flex-col justify-between border-b border-slate-200/70 bg-white/80 px-5 py-4 backdrop-blur-2xl transition-colors duration-200 dark:border-slate-800 dark:bg-[#18181B]/85 lg:fixed lg:inset-y-0 lg:left-0 lg:w-72 lg:border-b-0 lg:border-r lg:px-6 lg:py-7">
        <div className="flex items-center justify-between gap-4 lg:block lg:space-y-7">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#18181B] text-white shadow-md shadow-slate-900/15 dark:bg-[#0F766E]">
                <Layers className="h-5 w-5" />
              </div>
              <div>
                <p className="text-lg font-bold tracking-tight text-slate-950 dark:text-white">
                  WorkFlow
                </p>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {t.brandSubtitle}
                </p>
              </div>
            </div>
          </div>

          <div className="hidden lg:block">
            <PreferencesToggle initialTheme={theme} initialLang={lang} />
          </div>

          <div className="flex items-center gap-2 lg:block">
            <DashboardNav
              isAdmin={isAdmin}
              canApprove={canApprove}
              canMonitor={canMonitor}
              canManageOrg={canManageOrg}
              pendingApprovalCount={pendingApprovalCount}
              lang={lang}
            />
            <div className="flex items-center gap-2 lg:hidden">
              <PreferencesToggle initialTheme={theme} initialLang={lang} />
              <LogoutButton compact lang={lang} />
            </div>
          </div>
        </div>

        {/* Thẻ tài khoản đang đăng nhập & nút Đăng xuất (Desktop) */}
        <div className="hidden lg:block">
          <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white/90 p-4 shadow-sm dark:border-slate-800 dark:bg-[#191918]">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0F766E] text-sm font-bold text-white">
                {getInitials(currentUser.name)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-bold text-slate-950 dark:text-white">
                  {currentUser.name}
                </p>
                <p className="tabular-nums mt-0.5 truncate text-xs font-medium text-slate-500 dark:text-slate-400">
                  {currentUser.employeeCode} ·{" "}
                  {translateDepartmentName(
                    currentUser.department.code,
                    currentUser.department.name,
                    lang
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-teal-50/80 px-3 py-1.5 text-xs dark:bg-[#134E4A]/40">
              <span className="text-slate-600 dark:text-slate-300">
                {t.nav.roleLabel}
              </span>
              <span className="font-bold text-teal-700 dark:text-teal-300">
                {translateRoleName(
                  currentUser.role.code,
                  currentUser.role.name,
                  lang
                )}
              </span>
            </div>

            <div className="space-y-2">
              <ChangePasswordButton lang={lang} />
              <LogoutButton lang={lang} />
            </div>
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
