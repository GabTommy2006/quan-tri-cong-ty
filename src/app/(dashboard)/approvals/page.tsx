import { redirect } from "next/navigation";
import { canUserApproveRequests, requireCurrentUser } from "@/lib/session";
import {
  getPendingApprovalRequestsForUser,
  getProcessedApprovalHistoryForUser,
} from "@/features/leave-requests/server/queries";
import { ApprovalInboxTabs } from "@/features/leave-requests/components/ApprovalInboxTabs";

export default async function ApprovalsPage() {
  const currentUser = await requireCurrentUser();

  if (!canUserApproveRequests(currentUser)) {
    redirect("/requests");
  }

  const [pendingRequests, processedRequests] = await Promise.all([
    getPendingApprovalRequestsForUser(currentUser),
    getProcessedApprovalHistoryForUser(currentUser.id),
  ]);

  return (
    <div className="space-y-7">
      <h1 className="text-3xl font-bold tracking-tight text-slate-950">
        Cần phê duyệt
      </h1>

      <ApprovalInboxTabs
        currentUserId={currentUser.id}
        pendingRequests={pendingRequests}
        processedRequests={processedRequests}
      />
    </div>
  );
}
