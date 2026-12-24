import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { requireCurrentUser } from "@/lib/session";
import { getUserPreferences } from "@/lib/preferences";
import {
  getMessages,
  translateDepartmentName,
  translateRoleName,
} from "@/lib/i18n";
import { formatDateRangeVi, formatDateTimeVi } from "@/lib/format";
import { getLeaveRequestDetailById } from "@/features/leave-requests/server/queries";
import {
  LeaveTypeBadge,
  RequestStatusBadge,
} from "@/features/leave-requests/components/RequestStatusBadge";
import { CancelRequestButton } from "@/features/leave-requests/components/CancelRequestButton";
import { EditLeaveRequestButton } from "@/features/leave-requests/components/EditLeaveRequestButton";
import { ApprovalDecisionActions } from "@/features/workflow/components/ApprovalDecisionActions";
import { OverrideDecisionActions } from "@/features/workflow/components/OverrideDecisionActions";
import { ApprovalStepper } from "@/features/workflow/components/ApprovalStepper";

interface RequestDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function RequestDetailPage({
  params,
}: RequestDetailPageProps) {
  const [{ id }, currentUser, { lang }] = await Promise.all([
    params,
    requireCurrentUser(),
    getUserPreferences(),
  ]);
  const detail = await getLeaveRequestDetailById(id, currentUser);

  if (!detail) {
    notFound();
  }

  const t = getMessages(lang);
  const {
    request,
    currentStep,
    currentEligibleApprovers,
    canViewerApprove,
    overrideContext,
    canViewerCancel,
    canViewerEdit,
    canViewerResubmit,
  } = detail;

  const startDateIso = request.startDate.toISOString().slice(0, 10);
  const endDateIso = request.endDate.toISOString().slice(0, 10);
  const resubmitHref = `/requests/new?${new URLSearchParams({
    leaveType: request.leaveType,
    startDate: startDateIso,
    endDate: endDateIso,
    reason: request.reason,
  }).toString()}`;

  const returnToApprovals = canViewerApprove || Boolean(overrideContext);

  return (
    <div className="space-y-7">
      <Link
        href={returnToApprovals ? "/approvals" : "/requests"}
        className="inline-flex items-center gap-2 text-[15px] font-semibold text-slate-600 transition-colors hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>
          {returnToApprovals
            ? t.detail.backToApprovals
            : t.detail.backToRequests}
        </span>
      </Link>

      <div className="grid items-start gap-7 xl:grid-cols-[1.45fr_1fr]">
        <div className="space-y-6">
          <section className="surface-card p-7 sm:p-9">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2">
                <LeaveTypeBadge leaveType={request.leaveType} lang={lang} />
                <h1 className="tabular-nums text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
                  {formatDateRangeVi(request.startDate, request.endDate)}
                </h1>
              </div>

              <RequestStatusBadge status={request.status} lang={lang} />
            </div>

            <dl className="mt-7 divide-y divide-slate-200/70 text-base dark:divide-slate-800">
              <div className="flex items-center justify-between py-4">
                <dt className="text-slate-500 dark:text-slate-400">
                  {t.detail.daysLabel}
                </dt>
                <dd className="tabular-nums text-lg font-bold text-teal-600 dark:text-teal-400">
                  {request.totalDays} {t.requests.daysUnit}
                </dd>
              </div>

              <div className="flex items-center justify-between py-4">
                <dt className="text-slate-500 dark:text-slate-400">
                  {t.detail.requesterLabel}
                </dt>
                <dd className="font-bold text-slate-950 dark:text-white">
                  {request.requester.name}{" "}
                  <span className="font-medium text-slate-500 dark:text-slate-400">
                    (
                    {translateDepartmentName(
                      request.requester.department.code,
                      request.requester.department.name,
                      lang
                    )}
                    )
                  </span>
                </dd>
              </div>

              <div className="flex items-center justify-between py-4">
                <dt className="text-slate-500 dark:text-slate-400">
                  {t.detail.submittedAtLabel}
                </dt>
                <dd className="tabular-nums font-medium text-slate-800 dark:text-slate-200">
                  {formatDateTimeVi(request.createdAt)}
                </dd>
              </div>
            </dl>

            <div className="mt-6 border-t border-slate-200/70 pt-6 dark:border-slate-800">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                {t.detail.reasonLabel}
              </p>
              <p className="mt-2.5 whitespace-pre-line text-base leading-relaxed text-slate-800 dark:text-slate-200">
                {request.reason}
              </p>
            </div>

            {canViewerEdit || canViewerCancel || canViewerResubmit ? (
              <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-slate-200/70 pt-6 dark:border-slate-800">
                {canViewerEdit ? (
                  <EditLeaveRequestButton
                    requestId={request.id}
                    initialLeaveType={request.leaveType}
                    initialStartDateIso={startDateIso}
                    initialEndDateIso={endDateIso}
                    initialReason={request.reason}
                    lang={lang}
                  />
                ) : null}

                {canViewerCancel ? (
                  <CancelRequestButton requestId={request.id} lang={lang} />
                ) : null}

                {canViewerResubmit ? (
                  <Link
                    href={resubmitHref}
                    className="inline-flex items-center gap-2 rounded-xl bg-surface-ink px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand dark:bg-brand dark:hover:bg-brand-hover"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>{t.detail.resubmitButton}</span>
                  </Link>
                ) : null}
              </div>
            ) : null}
          </section>

          {canViewerApprove ? (
            <section className="surface-card space-y-4 p-7 sm:p-8">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-slate-950 dark:text-white">
                  {t.detail.decisionHeading}
                </h2>
                {currentStep ? (
                  <span className="rounded-lg bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700 dark:bg-brand-deep/50 dark:text-teal-300">
                    {t.detail.stepPrefix} {currentStep.stepOrder}:{" "}
                    {lang === "en"
                      ? translateRoleName(
                          currentStep.approverRole.code,
                          currentStep.approverRole.name,
                          lang
                        )
                      : currentStep.stepName}
                  </span>
                ) : null}
              </div>

              <ApprovalDecisionActions
                requestId={request.id}
                stepName={currentStep?.stepName}
                lang={lang}
              />
            </section>
          ) : null}

          {!canViewerApprove && overrideContext ? (
            <section className="surface-card space-y-4 border-amber-300/70 p-7 sm:p-8 dark:border-amber-800/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-slate-950 dark:text-white">
                  {t.detail.overrideHeading}
                </h2>
                <span className="rounded-lg bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
                  {t.detail.overrideBadge} · {t.detail.stepPrefix}{" "}
                  {overrideContext.targetStep.stepOrder}
                </span>
              </div>

              <OverrideDecisionActions
                requestId={request.id}
                skippedSteps={overrideContext.skippedSteps}
                lang={lang}
              />
            </section>
          ) : null}
        </div>

        <section className="surface-card p-7 sm:p-8">
          <div className="mb-6 flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-950 dark:text-white">
              {t.detail.timelineHeading}
            </h2>
            <span className="tabular-nums rounded-lg bg-surface-canvas px-2.5 py-1 text-xs font-bold text-slate-600 dark:bg-surface-darkMuted dark:text-slate-300">
              {t.detail.workflowVersionLabel} v{request.workflow.version}
            </span>
          </div>
          <ApprovalStepper
            steps={request.approvalSteps}
            currentEligibleApprovers={currentEligibleApprovers}
            lang={lang}
          />
        </section>
      </div>
    </div>
  );
}
