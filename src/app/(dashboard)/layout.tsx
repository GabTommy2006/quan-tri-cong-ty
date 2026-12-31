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
import {
  getAnnualLeaveQuotaSummaryForUser,
  getApprovedLeaveHistoryForUser,
  getPendingApprovalCountForUser,
} from "@/features/leave-requests/server/queries";
import { getPendingAdminChangeCount } from "@/features/admin-approvals/server/queries";
import { getNotificationsForUser } from "@/features/notifications/server/queries";
import { NotificationBell } from "@/features/notifications/components/NotificationBell";
import { LogoutButton } from "@/features/auth/components/LogoutButton";
import { MyProfileButton } from "@/features/auth/components/MyProfileButton";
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
  let currentUser = null;
  let pendingApprovalCount = 0;
  let pendingAdminChangeCount = 0;
  let approvedLeaves: Awaited<
    ReturnType<typeof getApprovedLeaveHistoryForUser>
  > = [];
  let annualQuota:
    | Awaited<ReturnType<typeof getAnnualLeaveQuotaSummaryForUser>>
    | undefined = undefined;
  let notificationData: Awaited<ReturnType<typeof getNotificationsForUser>> = {
    items: [],
    unreadCount: 0,
  };

  const prefsPromise = getUserPreferences();

  try {
    currentUser = await getCurrentUser();
    if (currentUser) {
      const [leaves, quotaSummary, notifications, approvalCount, adminCount] =
        await Promise.all([
          getApprovedLeaveHistoryForUser(currentUser.id),
          getAnnualLeaveQuotaSummaryForUser(
            currentUser.id,
            currentUser.annualLeaveQuota
          ),
          getNotificationsForUser(currentUser.id),
          canUserApproveRequests(currentUser)
            ? getPendingApprovalCountForUser(currentUser)
            : Promise.resolve(0),
          isSystemAdmin(currentUser)
            ? getPendingAdminChangeCount()
            : Promise.resolve(0),
        ]);
      approvedLeaves = leaves;
      annualQuota = quotaSummary;
      notificationData = notifications;
      pendingApprovalCount = approvalCount;
      pendingAdminChangeCount = adminCount;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return <DatabaseSetupNotice reason="CONNECTION_FAILED" detail={message} />;
  }

  const { theme, lang } = await prefsPromise;
  const t = getMessages(lang);

  if (!currentUser) {
    redirect("/login");
  }

  const canApprove = canUserApproveRequests(currentUser);
  const canMonitor = canUserMonitorCompany(currentUser);
  const canManageOrg = canUserManageOrganization(currentUser);
  const isAdmin = isSystemAdmin(currentUser);

  return (
    <div className="min-h-screen lg:flex">
      {/* Thanh Sidebar cố định sát mép trái — bố cục 3 tầng chống tràn màn hình */}
      <aside className="sticky top-0 z-30 flex flex-col border-b border-slate-200/70 bg-white/95 px-4 py-3 backdrop-blur-md transition-colors duration-200 dark:border-slate-800 dark:bg-surface-ink/95 lg:fixed lg:inset-y-0 lg:left-0 lg:h-screen lg:w-64 lg:overflow-hidden lg:border-b-0 lg:border-r lg:px-4 lg:py-5">
        {/* Tầng 1 (Cố định trên): Thương hiệu + Chuông thông báo + Đổi giao diện/ngôn ngữ */}
        <div className="flex shrink-0 items-center justify-between gap-3 lg:block lg:space-y-3.5">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-ink text-white shadow-md shadow-slate-900/15 dark:bg-brand">
                <Layers className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-base font-bold tracking-tight text-slate-950 dark:text-white">
                  Kora
                </p>
                <p className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {t.brandSubtitle}
                </p>
              </div>
            </div>

            <div className="hidden lg:block">
              <NotificationBell
                initialItems={notificationData.items}
                initialUnreadCount={notificationData.unreadCount}
                lang={lang}
              />
            </div>
          </div>

          <div className="hidden lg:block">
            <PreferencesToggle initialTheme={theme} initialLang={lang} />
          </div>

          {/* Menu + nút gọn trên Mobile/Tablet */}
          <div className="flex items-center gap-2 lg:hidden">
            <DashboardNav
              isAdmin={isAdmin}
              canApprove={canApprove}
              canMonitor={canMonitor}
              canManageOrg={canManageOrg}
              pendingApprovalCount={pendingApprovalCount}
              pendingAdminChangeCount={pendingAdminChangeCount}
              lang={lang}
            />
            <NotificationBell
              initialItems={notificationData.items}
              initialUnreadCount={notificationData.unreadCount}
              lang={lang}
            />
            <PreferencesToggle initialTheme={theme} initialLang={lang} />
            <LogoutButton compact lang={lang} />
          </div>
        </div>

        {/* Tầng 2 (Cuộn độc lập nếu màn hình thấp): Danh sách điều hướng Desktop */}
        <div className="hidden lg:mt-4 lg:block lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-1">
          <DashboardNav
            isAdmin={isAdmin}
            canApprove={canApprove}
            canMonitor={canMonitor}
            canManageOrg={canManageOrg}
            pendingApprovalCount={pendingApprovalCount}
            pendingAdminChangeCount={pendingAdminChangeCount}
            lang={lang}
          />
        </div>

        {/* Tầng 3 (Luôn ghim gọn ở đáy, không bao giờ bị che khuất): Thẻ tài khoản & Đăng xuất */}
        <div className="hidden shrink-0 lg:mt-3 lg:block lg:border-t lg:border-slate-200/70 lg:pt-3 dark:lg:border-slate-800">
          <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-white/90 p-3 shadow-sm dark:border-slate-800 dark:bg-surface-darkCard">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand text-xs font-bold text-white">
                {currentUser.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  getInitials(currentUser.name)
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-slate-950 dark:text-white">
                  {currentUser.name}
                </p>
                <p className="tabular-nums truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {currentUser.employeeCode} ·{" "}
                  {translateDepartmentName(
                    currentUser.department.code,
                    currentUser.department.name,
                    lang
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg bg-teal-50/80 px-2.5 py-1 text-[11px] dark:bg-brand-deep/40">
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

            <div className="space-y-1.5">
              <MyProfileButton
                user={{
                  id: currentUser.id,
                  employeeCode: currentUser.employeeCode,
                  name: currentUser.name,
                  email: currentUser.email,
                  phone: currentUser.phone,
                  gender: currentUser.gender,
                  dateOfBirth: currentUser.dateOfBirth,
                  placeOfBirth: currentUser.placeOfBirth,
                  hometown: currentUser.hometown,
                  residenceAddress: currentUser.residenceAddress,
                  avatarUrl: currentUser.avatarUrl,
                  department: {
                    code: currentUser.department.code,
                    name: currentUser.department.name,
                  },
                  role: {
                    code: currentUser.role.code,
                    name: currentUser.role.name,
                    level: currentUser.role.level,
                  },
                }}
                approvedLeaves={approvedLeaves}
                annualQuota={annualQuota}
                lang={lang}
              />
              <LogoutButton lang={lang} />
            </div>
          </div>
        </div>
      </aside>

      {/* Khu vực nội dung chính */}
      <main className="flex-1 px-4 py-6 sm:px-6 lg:ml-64 lg:px-8 lg:py-8">
        <div className="mx-auto w-full max-w-[1600px]">{children}</div>
      </main>
    </div>
  );
}
