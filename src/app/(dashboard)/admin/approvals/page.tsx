import { redirect } from "next/navigation";
import {
  canUserManageOrganization,
  getDefaultLandingRoute,
  isSystemAdmin,
  requireCurrentUser,
} from "@/lib/session";
import { getUserPreferences } from "@/lib/preferences";
import { getMessages } from "@/lib/i18n";
import { getAdminChangeRequests } from "@/features/admin-approvals/server/queries";
import { AdminChangeRequestsBoard } from "@/features/admin-approvals/components/AdminChangeRequestsBoard";

export const dynamic = "force-dynamic";

export default async function AdminApprovalsPage() {
  const [currentUser, { lang }] = await Promise.all([
    requireCurrentUser(),
    getUserPreferences(),
  ]);

  if (!canUserManageOrganization(currentUser)) {
    redirect(getDefaultLandingRoute(currentUser));
  }

  const isAdmin = isSystemAdmin(currentUser);
  const requests = await getAdminChangeRequests({
    viewerId: currentUser.id,
    isAdmin,
  });
  const t = getMessages(lang);

  return (
    <div className="space-y-7">
      <h1 className="text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
        {isAdmin
          ? t.adminApprovals.adminTitle
          : t.adminApprovals.directorTitle}
      </h1>

      <AdminChangeRequestsBoard
        requests={requests}
        isAdmin={isAdmin}
        lang={lang}
      />
    </div>
  );
}
