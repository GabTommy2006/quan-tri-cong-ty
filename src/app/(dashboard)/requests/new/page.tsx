import { redirect } from "next/navigation";
import { isSystemAdmin, requireCurrentUser } from "@/lib/session";
import { getUserPreferences } from "@/lib/preferences";
import { getMessages } from "@/lib/i18n";
import { getTodayIsoDate } from "@/lib/format";
import { getActiveWorkflowByCode } from "@/features/workflow/server/queries";
import { WORKFLOW_CODES } from "@/features/workflow/types";
import { LeaveRequestForm } from "@/features/leave-requests/components/LeaveRequestForm";

export default async function NewLeaveRequestPage() {
  const [currentUser, activeWorkflow, { lang }] = await Promise.all([
    requireCurrentUser(),
    getActiveWorkflowByCode(WORKFLOW_CODES.LEAVE_REQUEST),
    getUserPreferences(),
  ]);

  if (isSystemAdmin(currentUser)) {
    redirect("/admin/organization");
  }
  const t = getMessages(lang);

  return (
    <div className="space-y-7">
      <h1 className="text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
        {t.newRequest.title}
      </h1>

      <LeaveRequestForm
        currentUser={{
          name: currentUser.name,
          employeeCode: currentUser.employeeCode,
          department: {
            code: currentUser.department.code,
            name: currentUser.department.name,
          },
        }}
        workflowSteps={activeWorkflow?.steps ?? []}
        defaultDateIso={getTodayIsoDate()}
        lang={lang}
      />
    </div>
  );
}
