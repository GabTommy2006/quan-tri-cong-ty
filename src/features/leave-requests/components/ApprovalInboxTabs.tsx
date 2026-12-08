"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ChevronRight,
  Inbox,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDateTimeVi, formatDateVi } from "@/lib/format";
import { ApprovalDecisionActions } from "@/features/workflow/components/ApprovalDecisionActions";
import { ApprovalStepperCompact } from "@/features/workflow/components/ApprovalStepper";
import type { LeaveRequestWithDetails } from "../types";
import { LeaveTypeBadge, RequestStatusBadge } from "./RequestStatusBadge";

interface ApprovalInboxTabsProps {
  currentUserId: string;
  pendingRequests: LeaveRequestWithDetails[];
  processedRequests: LeaveRequestWithDetails[];
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function ApprovalInboxTabs({
  currentUserId,
  pendingRequests,
  processedRequests,
}: ApprovalInboxTabsProps) {
  const [activeTab, setActiveTab] = useState<"PENDING" | "HISTORY">("PENDING");
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      {/* Thông báo sau khi bấm Duyệt / Từ chối */}
      {feedbackMessage ? (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/95 px-5 py-3.5 text-sm font-medium text-emerald-950 shadow-sm"
        >
          <span className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <span>{feedbackMessage}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedbackMessage(null)}
            aria-label="Đóng thông báo"
            className="rounded-lg p-1 text-emerald-700 hover:bg-emerald-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {/* Thanh chuyển Tab */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("PENDING")}
          className={cn(
            "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all",
            activeTab === "PENDING"
              ? "bg-slate-900 text-white shadow-sm"
              : "bg-white/80 text-slate-700 hover:bg-white hover:text-slate-950"
          )}
        >
          <span>Chờ tôi duyệt</span>
          <span
            className={cn(
              "tabular-nums rounded-full px-2 py-0.5 text-xs",
              activeTab === "PENDING"
                ? "bg-white/20 text-white"
                : "bg-indigo-100 text-indigo-700"
            )}
          >
            {pendingRequests.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("HISTORY")}
          className={cn(
            "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all",
            activeTab === "HISTORY"
              ? "bg-slate-900 text-white shadow-sm"
              : "bg-white/80 text-slate-700 hover:bg-white hover:text-slate-950"
          )}
        >
          <span>Đã xử lý</span>
          <span
            className={cn(
              "tabular-nums rounded-full px-2 py-0.5 text-xs",
              activeTab === "HISTORY"
                ? "bg-white/20 text-white"
                : "bg-slate-100 text-slate-600"
            )}
          >
            {processedRequests.length}
          </span>
        </button>
      </div>

      {/* TAB 1: DANH SÁCH CHỜ TÔI DUYỆT */}
      {activeTab === "PENDING" ? (
        pendingRequests.length === 0 ? (
          <div className="surface-card flex flex-col items-center justify-center px-8 py-20 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
              <Inbox className="h-7 w-7" />
            </div>
            <p className="mt-5 text-lg font-bold text-slate-900">
              Không có đơn nào chờ bạn duyệt
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {pendingRequests.map((req) => {
              const currentStep = req.approvalSteps.find(
                (step) => step.status === "CURRENT"
              );

              return (
                <article
                  key={req.id}
                  className="surface-card space-y-5 p-6 sm:p-7"
                >
                  {/* Đầu thẻ: Người nộp + loại nghỉ + liên kết chi tiết */}
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold text-white">
                        {getInitials(req.requester.name)}
                      </div>
                      <div>
                        <p className="text-base font-bold text-slate-950">
                          {req.requester.name}
                        </p>
                        <p className="text-xs font-medium text-slate-500">
                          {req.requester.role.name} · {req.requester.department.name}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <LeaveTypeBadge leaveType={req.leaveType} />
                      <Link
                        href={`/requests/${req.id}`}
                        className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200/80 hover:text-slate-950"
                      >
                        <span>Chi tiết</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>

                  {/* Thời gian nghỉ & Lý do */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-baseline gap-3">
                      <p className="tabular-nums text-xl font-bold text-slate-950">
                        {req.totalDays === 1
                          ? formatDateVi(req.startDate)
                          : `${formatDateVi(req.startDate)} – ${formatDateVi(req.endDate)}`}
                      </p>
                      <span className="tabular-nums rounded-xl bg-indigo-50 px-3 py-1 text-sm font-bold text-indigo-700">
                        {req.totalDays} ngày
                      </span>
                    </div>

                    <p className="whitespace-pre-line text-[15px] leading-relaxed text-slate-700">
                      {req.reason}
                    </p>
                  </div>

                  {/* Tiến trình hiện tại */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-y border-slate-200/70 py-4">
                    <ApprovalStepperCompact steps={req.approvalSteps} />
                    {currentStep ? (
                      <span className="text-xs font-bold text-indigo-600">
                        Bước {currentStep.stepOrder}: {currentStep.stepName}
                      </span>
                    ) : null}
                  </div>

                  {/* Cụm nút Phê duyệt / Từ chối trực tiếp */}
                  <ApprovalDecisionActions
                    requestId={req.id}
                    stepName={currentStep?.stepName}
                    onSuccess={(msg) => setFeedbackMessage(msg)}
                  />
                </article>
              );
            })}
          </div>
        )
      ) : processedRequests.length === 0 ? (
        <div className="surface-card flex flex-col items-center justify-center px-8 py-20 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <Inbox className="h-7 w-7" />
          </div>
          <p className="mt-5 text-lg font-bold text-slate-900">
            Chưa có lịch sử xử lý nào
          </p>
        </div>
      ) : (
        /* TAB 2: LỊCH SỬ ĐƠN ĐÃ XỬ LÝ */
        <div className="grid gap-5 md:grid-cols-2">
          {processedRequests.map((req) => {
            const myStep = req.approvalSteps.find(
              (step) => step.actedById === currentUserId
            );

            return (
              <Link
                key={req.id}
                href={`/requests/${req.id}`}
                className="surface-card-interactive group flex flex-col justify-between p-6 sm:p-7"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-base font-bold text-slate-950">
                        {req.requester.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {req.requester.department.name}
                      </p>
                    </div>
                    <RequestStatusBadge status={req.status} />
                  </div>

                  <div className="mt-4 flex items-baseline justify-between gap-2">
                    <p className="tabular-nums text-lg font-bold text-slate-900">
                      {req.totalDays === 1
                        ? formatDateVi(req.startDate)
                        : `${formatDateVi(req.startDate)} – ${formatDateVi(req.endDate)}`}
                    </p>
                    <span className="tabular-nums rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                      {req.totalDays} ngày
                    </span>
                  </div>

                  {myStep ? (
                    <p className="tabular-nums mt-3 text-xs font-medium text-slate-600">
                      Bạn đã{" "}
                      <span
                        className={cn(
                          "font-bold",
                          myStep.status === "APPROVED"
                            ? "text-emerald-700"
                            : "text-rose-700"
                        )}
                      >
                        {myStep.status === "APPROVED" ? "phê duyệt" : "từ chối"}
                      </span>
                      {myStep.actedAt
                        ? ` lúc ${formatDateTimeVi(myStep.actedAt)}`
                        : ""}
                    </p>
                  ) : null}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-200/70 pt-4">
                  <ApprovalStepperCompact steps={req.approvalSteps} />
                  <ChevronRight className="h-5 w-5 text-slate-400 transition-transform duration-150 group-hover:translate-x-1 group-hover:text-slate-800" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
