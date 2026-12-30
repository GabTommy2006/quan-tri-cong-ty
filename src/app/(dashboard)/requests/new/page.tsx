import { redirect } from "next/navigation";
import { LeaveType } from "@prisma/client";
import { isSystemAdmin, requireCurrentUser } from "@/lib/session";
import { getUserPreferences } from "@/lib/preferences";
import { getMessages } from "@/lib/i18n";
import { getTodayIsoDate } from "@/lib/format";
import { getActiveWorkflowByCode } from "@/features/workflow/server/queries";
import { WORKFLOW_CODES } from "@/features/workflow/types";
import { getAnnualLeaveQuotaSummaryForUser } from "@/features/leave-requests/server/queries";
import { LeaveRequestForm } from "@/features/leave-requests/components/LeaveRequestForm";

const VALID_LEAVE_TYPES = new Set<string>(Object.values(LeaveType));
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

interface NewLeaveRequestPageProps {
  searchParams: Promise<{
    leaveType?: string;
    startDate?: string;
    endDate?: string;
    reason?: string;
  }>;
}

export default async function NewLeaveRequestPage({
  searchParams,
}: NewLeaveRequestPageProps) {
  const [currentUser, activeWorkflow, { lang }, params] = await Promise.all([
    requireCurrentUser(),
    getActiveWorkflowByCode(WORKFLOW_CODES.LEAVE_REQUEST),
    getUserPreferences(),
    searchParams,
  ]);

  if (isSystemAdmin(currentUser)) {
    redirect("/admin/organization");
  }
  const annualQuota = await getAnnualLeaveQuotaSummaryForUser(
    currentUser.id,
    currentUser.annualLeaveQuota
  );
  const t = getMessages(lang);

  const initialLeaveType =
    params.leaveType && VALID_LEAVE_TYPES.has(params.leaveType)
      ? (params.leaveType as LeaveType)
      : undefined;
  const initialStartDate =
    params.startDate && ISO_DATE_RE.test(params.startDate)
      ? params.startDate
      : undefined;
  const initialEndDate =
    params.endDate && ISO_DATE_RE.test(params.endDate)
      ? params.endDate
      : undefined;
  const initialReason =
    typeof params.reason === "string" ? params.reason.slice(0, 1000) : undefined;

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
        workflowVersion={activeWorkflow?.version}
        annualQuota={annualQuota}
        defaultDateIso={getTodayIsoDate()}
        initialValues={{
          leaveType: initialLeaveType,
          startDate: initialStartDate,
          endDate: initialEndDate,
          reason: initialReason,
        }}
        lang={lang}
      />
    </div>
  );
}
