import { redirect } from "next/navigation";
import {
  canUserApproveRequests,
  canUserMonitorCompany,
  requireCurrentUser,
} from "@/lib/session";
import { getUserPreferences } from "@/lib/preferences";
import { getMessages } from "@/lib/i18n";
import { getAllCompanyLeaveRequests } from "@/features/leave-requests/server/queries";
import { CompanyMonitorBoard } from "@/features/leave-requests/components/CompanyMonitorBoard";

export default async function CompanyMonitorPage() {
  const [currentUser, { lang }] = await Promise.all([
    requireCurrentUser(),
    getUserPreferences(),
  ]);

  if (!canUserMonitorCompany(currentUser)) {
    redirect(canUserApproveRequests(currentUser) ? "/approvals" : "/requests");
  }

  const requests = await getAllCompanyLeaveRequests();
  const t = getMessages(lang);

  return (
    <div className="space-y-7">
      <h1 className="text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
        {t.monitor.title}
      </h1>

      <CompanyMonitorBoard requests={requests} lang={lang} />
    </div>
  );
}
