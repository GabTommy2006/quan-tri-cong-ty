import { redirect } from "next/navigation";
import { canUserApproveRequests, requireCurrentUser } from "@/lib/session";
import { getUserPreferences } from "@/lib/preferences";
import { getMessages } from "@/lib/i18n";
import {
  getOverrideableRequestsForUser,
  getPendingApprovalRequestsForUser,
  getProcessedApprovalHistoryForUser,
} from "@/features/leave-requests/server/queries";
import { ApprovalInboxTabs } from "@/features/leave-requests/components/ApprovalInboxTabs";

export default async function ApprovalsPage() {
  const [currentUser, { lang }] = await Promise.all([
    requireCurrentUser(),
    getUserPreferences(),
  ]);

  if (!canUserApproveRequests(currentUser)) {
    redirect("/requests");
  }

  const [pendingRequests, overrideableRequests, processedRequests] =
    await Promise.all([
      getPendingApprovalRequestsForUser(currentUser),
      getOverrideableRequestsForUser(currentUser),
      getProcessedApprovalHistoryForUser(currentUser.id),
    ]);

  const t = getMessages(lang);
  const showOverrideTab =
    currentUser.role.level >= 3 || overrideableRequests.length > 0;

  return (
    <div className="space-y-7">
      <h1 className="text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
        {t.approvals.title}
      </h1>

      <ApprovalInboxTabs
        currentUserId={currentUser.id}
        pendingRequests={pendingRequests}
        overrideableRequests={overrideableRequests}
        processedRequests={processedRequests}
        showOverrideTab={showOverrideTab}
        lang={lang}
      />
    </div>
  );
}
