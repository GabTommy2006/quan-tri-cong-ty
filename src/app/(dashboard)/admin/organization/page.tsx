import { redirect } from "next/navigation";
import {
  canUserApproveRequests,
  canUserManageOrganization,
  requireCurrentUser,
} from "@/lib/session";
import { getUserPreferences } from "@/lib/preferences";
import { getMessages } from "@/lib/i18n";
import { getOrganizationAdminData } from "@/features/organization/server/queries";
import { OrganizationAdminBoard } from "@/features/organization/components/OrganizationAdminBoard";

export default async function OrganizationAdminPage() {
  const [currentUser, { lang }] = await Promise.all([
    requireCurrentUser(),
    getUserPreferences(),
  ]);

  if (!canUserManageOrganization(currentUser)) {
    redirect(canUserApproveRequests(currentUser) ? "/approvals" : "/requests");
  }

  const data = await getOrganizationAdminData();
  const t = getMessages(lang);

  return (
    <div className="space-y-7">
      <h1 className="text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
        {t.organization.title}
      </h1>

      <OrganizationAdminBoard
        currentUserId={currentUser.id}
        currentUserRoleCode={currentUser.role.code}
        data={data}
        lang={lang}
      />
    </div>
  );
}
