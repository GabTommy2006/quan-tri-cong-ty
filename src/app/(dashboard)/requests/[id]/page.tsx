import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireCurrentUser } from "@/lib/session";
import { formatDateTimeVi, formatDateVi } from "@/lib/format";
import { getLeaveRequestDetailById } from "@/features/leave-requests/server/queries";
import {
  LeaveTypeBadge,
  RequestStatusBadge,
} from "@/features/leave-requests/components/RequestStatusBadge";
import { CancelRequestButton } from "@/features/leave-requests/components/CancelRequestButton";
import { ApprovalStepper } from "@/features/workflow/components/ApprovalStepper";

interface RequestDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function RequestDetailPage({
  params,
}: RequestDetailPageProps) {
  const { id } = await params;
  const currentUser = await requireCurrentUser();
  const detail = await getLeaveRequestDetailById(id, currentUser);

  if (!detail) {
    notFound();
  }

  const { request, currentEligibleApprovers, canViewerCancel } = detail;

  return (
    <div className="space-y-7">
      <Link
        href="/requests"
        className="inline-flex items-center gap-2 text-[15px] font-semibold text-slate-600 transition-colors hover:text-slate-950"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Đơn nghỉ phép</span>
      </Link>

      <div className="grid items-start gap-7 xl:grid-cols-[1.45fr_1fr]">
        {/* Card thông tin đơn cỡ lớn */}
        <section className="surface-card p-7 sm:p-9">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <LeaveTypeBadge leaveType={request.leaveType} />
              <h1 className="tabular-nums text-3xl font-bold tracking-tight text-slate-950">
                {request.totalDays === 1
                  ? formatDateVi(request.startDate)
                  : `${formatDateVi(request.startDate)} – ${formatDateVi(request.endDate)}`}
              </h1>
            </div>

            <RequestStatusBadge status={request.status} />
          </div>

          <dl className="mt-7 divide-y divide-slate-200/70 text-base">
            <div className="flex items-center justify-between py-4">
              <dt className="text-slate-500">Số ngày nghỉ</dt>
              <dd className="tabular-nums text-lg font-bold text-indigo-600">
                {request.totalDays} ngày
              </dd>
            </div>

            <div className="flex items-center justify-between py-4">
              <dt className="text-slate-500">Người nộp đơn</dt>
              <dd className="font-bold text-slate-950">
                {request.requester.name}{" "}
                <span className="font-medium text-slate-500">
                  ({request.requester.department.name})
                </span>
              </dd>
            </div>

            <div className="flex items-center justify-between py-4">
              <dt className="text-slate-500">Thời gian gửi</dt>
              <dd className="tabular-nums font-medium text-slate-800">
                {formatDateTimeVi(request.createdAt)}
              </dd>
            </div>
          </dl>

          <div className="mt-6 border-t border-slate-200/70 pt-6">
            <p className="text-sm font-bold text-slate-700">Lý do xin nghỉ</p>
            <p className="mt-2.5 whitespace-pre-line text-base leading-relaxed text-slate-800">
              {request.reason}
            </p>
          </div>

          {canViewerCancel ? (
            <div className="mt-7 border-t border-slate-200/70 pt-6">
              <CancelRequestButton requestId={request.id} />
            </div>
          ) : null}
        </section>

        {/* Card tiến trình duyệt cỡ lớn */}
        <section className="surface-card p-7 sm:p-8">
          <h2 className="mb-6 text-lg font-bold text-slate-950">
            Tiến trình phê duyệt
          </h2>
          <ApprovalStepper
            steps={request.approvalSteps}
            currentEligibleApprovers={currentEligibleApprovers}
          />
        </section>
      </div>
    </div>
  );
}
