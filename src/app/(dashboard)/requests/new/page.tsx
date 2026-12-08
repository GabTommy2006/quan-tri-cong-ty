import { requireCurrentUser } from "@/lib/session";
import { getTodayIsoDate } from "@/lib/format";
import { getActiveWorkflowByCode } from "@/features/workflow/server/queries";
import { WORKFLOW_CODES } from "@/features/workflow/types";
import { LeaveRequestForm } from "@/features/leave-requests/components/LeaveRequestForm";

export default async function NewLeaveRequestPage() {
  const [currentUser, activeWorkflow] = await Promise.all([
    requireCurrentUser(),
    getActiveWorkflowByCode(WORKFLOW_CODES.LEAVE_REQUEST),
  ]);

  return (
    <div className="space-y-7">
      <h1 className="text-3xl font-bold tracking-tight text-slate-950">
        Tạo đơn nghỉ phép
      </h1>

      <LeaveRequestForm
        currentUser={currentUser}
        workflowSteps={activeWorkflow?.steps ?? []}
        defaultDateIso={getTodayIsoDate()}
      />
    </div>
  );
}
