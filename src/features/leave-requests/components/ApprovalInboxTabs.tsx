"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, ChevronRight, Inbox, ShieldAlert, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDateRangeVi, formatDateTimeVi } from "@/lib/format";
import {
  getMessages,
  translateDepartmentName,
  translateRoleName,
  type Locale,
} from "@/lib/i18n";
import { ApprovalDecisionActions } from "@/features/workflow/components/ApprovalDecisionActions";
import { ApprovalStepperCompact } from "@/features/workflow/components/ApprovalStepper";
import type { LeaveRequestWithDetails } from "../types";
import { LeaveTypeBadge, RequestStatusBadge } from "./RequestStatusBadge";

interface ApprovalInboxTabsProps {
  currentUserId: string;
  pendingRequests: LeaveRequestWithDetails[];
  overrideableRequests?: LeaveRequestWithDetails[];
  processedRequests: LeaveRequestWithDetails[];
  showOverrideTab?: boolean;
  lang?: Locale;
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function ApprovalInboxTabs({
  currentUserId,
  pendingRequests,
  overrideableRequests = [],
  processedRequests,
  showOverrideTab = false,
  lang = "vi",
}: ApprovalInboxTabsProps) {
  const t = getMessages(lang);
  const [activeTab, setActiveTab] = useState<"PENDING" | "OVERRIDE" | "HISTORY">(
    "PENDING"
  );
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      {feedbackMessage ? (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/95 px-5 py-3.5 text-sm font-medium text-emerald-950 shadow-sm dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-200"
        >
          <span className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{feedbackMessage}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedbackMessage(null)}
            aria-label="Close"
            className="rounded-lg p-1 text-emerald-700 hover:bg-emerald-100 dark:text-emerald-300 dark:hover:bg-emerald-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("PENDING")}
          className={cn(
            "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-150",
            activeTab === "PENDING"
              ? "bg-[#18181B] text-white shadow-sm hover:bg-[#0F766E] dark:bg-[#0F766E] dark:hover:bg-[#0D9488]"
              : "bg-white/85 text-slate-700 hover:bg-[#CCFBF1] hover:text-[#0F766E] dark:bg-[#191918] dark:text-slate-300 dark:hover:bg-[#134E4A]/50 dark:hover:text-white"
          )}
        >
          <span>{t.approvals.pendingTab}</span>
          <span
            className={cn(
              "tabular-nums rounded-full px-2 py-0.5 text-xs",
              activeTab === "PENDING"
                ? "bg-white/20 text-white"
                : "bg-teal-100 text-teal-700 dark:bg-[#134E4A]/60 dark:text-teal-200"
            )}
          >
            {pendingRequests.length}
          </span>
        </button>

        {showOverrideTab ? (
          <button
            type="button"
            onClick={() => setActiveTab("OVERRIDE")}
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-150",
              activeTab === "OVERRIDE"
                ? "bg-[#18181B] text-white shadow-sm hover:bg-[#0F766E] dark:bg-[#0F766E] dark:hover:bg-[#0D9488]"
                : "bg-white/85 text-slate-700 hover:bg-[#CCFBF1] hover:text-[#0F766E] dark:bg-[#191918] dark:text-slate-300 dark:hover:bg-[#134E4A]/50 dark:hover:text-white"
            )}
          >
            <ShieldAlert className="h-4 w-4" />
            <span>{t.approvals.overrideTab}</span>
            <span
              className={cn(
                "tabular-nums rounded-full px-2 py-0.5 text-xs",
                activeTab === "OVERRIDE"
                  ? "bg-white/20 text-white"
                  : "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
              )}
            >
              {overrideableRequests.length}
            </span>
          </button>
        ) : null}

        <button
          type="button"
          onClick={() => setActiveTab("HISTORY")}
          className={cn(
            "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-150",
            activeTab === "HISTORY"
              ? "bg-[#18181B] text-white shadow-sm hover:bg-[#0F766E] dark:bg-[#0F766E] dark:hover:bg-[#0D9488]"
              : "bg-white/85 text-slate-700 hover:bg-[#CCFBF1] hover:text-[#0F766E] dark:bg-[#191918] dark:text-slate-300 dark:hover:bg-[#134E4A]/50 dark:hover:text-white"
          )}
        >
          <span>{t.approvals.historyTab}</span>
          <span
            className={cn(
              "tabular-nums rounded-full px-2 py-0.5 text-xs",
              activeTab === "HISTORY"
                ? "bg-white/20 text-white"
                : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
            )}
          >
            {processedRequests.length}
          </span>
        </button>
      </div>

      {activeTab === "PENDING" ? (
        pendingRequests.length === 0 ? (
          <div className="surface-card flex flex-col items-center justify-center px-8 py-20 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              <Inbox className="h-7 w-7" />
            </div>
            <p className="mt-5 text-lg font-bold text-slate-900 dark:text-white">
              {t.approvals.emptyPending}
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
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#18181B] text-sm font-bold text-white dark:bg-[#0F766E]">
                        {getInitials(req.requester.name)}
                      </div>
                      <div>
                        <p className="text-base font-bold text-slate-950 dark:text-white">
                          {req.requester.name}
                        </p>
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {translateRoleName(
                            req.requester.role.code,
                            req.requester.role.name,
                            lang
                          )}{" "}
                          ·{" "}
                          {translateDepartmentName(
                            req.requester.department.code,
                            req.requester.department.name,
                            lang
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <LeaveTypeBadge leaveType={req.leaveType} lang={lang} />
                      <Link
                        href={`/requests/${req.id}`}
                        className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-[#CCFBF1] hover:text-[#0F766E] dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-[#134E4A]/60 dark:hover:text-white"
                      >
                        <span>{t.approvals.detailLink}</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-baseline gap-3">
                      <p className="tabular-nums text-xl font-bold text-slate-950 dark:text-white">
                        {formatDateRangeVi(req.startDate, req.endDate)}
                      </p>
                      <span className="tabular-nums rounded-xl bg-teal-50 px-3 py-1 text-sm font-bold text-teal-700 dark:bg-[#134E4A]/50 dark:text-teal-300">
                        {req.totalDays} {t.requests.daysUnit}
                      </span>
                    </div>

                    <p className="whitespace-pre-line text-[15px] leading-relaxed text-slate-700 dark:text-slate-300">
                      {req.reason}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-y border-slate-200/70 py-4 dark:border-slate-800">
                    <ApprovalStepperCompact steps={req.approvalSteps} />
                    {currentStep ? (
                      <span className="text-xs font-bold text-teal-600 dark:text-teal-400">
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
                    requestId={req.id}
                    stepName={currentStep?.stepName}
                    lang={lang}
                    onSuccess={(msg) => setFeedbackMessage(msg)}
                  />
                </article>
              );
            })}
          </div>
        )
      ) : activeTab === "OVERRIDE" ? (
        overrideableRequests.length === 0 ? (
          <div className="surface-card flex flex-col items-center justify-center px-8 py-20 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <p className="mt-5 text-lg font-bold text-slate-900 dark:text-white">
              {t.approvals.emptyOverride}
            </p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {overrideableRequests.map((req) => {
              const currentStep = req.approvalSteps.find(
                (step) => step.status === "CURRENT"
              );

              return (
                <Link
                  key={req.id}
                  href={`/requests/${req.id}`}
                  className="surface-card-interactive group flex flex-col justify-between p-6 sm:p-7"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-base font-bold text-slate-950 dark:text-white">
                          {req.requester.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {translateRoleName(
                            req.requester.role.code,
                            req.requester.role.name,
                            lang
                          )}{" "}
                          ·{" "}
                          {translateDepartmentName(
                            req.requester.department.code,
                            req.requester.department.name,
                            lang
                          )}
                        </p>
                      </div>
                      <LeaveTypeBadge leaveType={req.leaveType} lang={lang} />
                    </div>

                    <div className="mt-4 flex items-baseline justify-between gap-2">
                      <p className="tabular-nums text-lg font-bold text-slate-900 dark:text-white">
                        {formatDateRangeVi(req.startDate, req.endDate)}
                      </p>
                      <span className="tabular-nums rounded-lg bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-700 dark:bg-[#134E4A]/50 dark:text-teal-300">
                        {req.totalDays} {t.requests.daysUnit}
                      </span>
                    </div>

                    {currentStep ? (
                      <p className="mt-3 text-xs font-semibold text-amber-700 dark:text-amber-400">
                        {t.approvals.stalledAtPrefix}{" "}
                        {t.detail.stepPrefix} {currentStep.stepOrder} ·{" "}
                        {lang === "en"
                          ? translateRoleName(
                              currentStep.approverRole.code,
                              currentStep.approverRole.name,
                              lang
                            )
                          : currentStep.stepName}
                      </p>
                    ) : null}
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-200/70 pt-4 dark:border-slate-800">
                    <ApprovalStepperCompact steps={req.approvalSteps} />
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0F766E] dark:text-teal-400">
                      <span>{t.approvals.overrideActionLink}</span>
                      <ChevronRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )
      ) : processedRequests.length === 0 ? (
        <div className="surface-card flex flex-col items-center justify-center px-8 py-20 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            <Inbox className="h-7 w-7" />
          </div>
          <p className="mt-5 text-lg font-bold text-slate-900 dark:text-white">
            {t.approvals.emptyHistory}
          </p>
        </div>
      ) : (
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
                      <p className="text-base font-bold text-slate-950 dark:text-white">
                        {req.requester.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {translateDepartmentName(
                          req.requester.department.code,
                          req.requester.department.name,
                          lang
                        )}
                      </p>
                    </div>
                    <RequestStatusBadge status={req.status} lang={lang} />
                  </div>

                  <div className="mt-4 flex items-baseline justify-between gap-2">
                    <p className="tabular-nums text-lg font-bold text-slate-900 dark:text-white">
                      {formatDateRangeVi(req.startDate, req.endDate)}
                    </p>
                    <span className="tabular-nums rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {req.totalDays} {t.requests.daysUnit}
                    </span>
                  </div>

                  {myStep ? (
                    <p className="tabular-nums mt-3 text-xs font-medium text-slate-600 dark:text-slate-400">
                      <span
                        className={cn(
                          "font-bold",
                          myStep.status === "APPROVED"
                            ? "text-emerald-700 dark:text-emerald-400"
                            : "text-rose-700 dark:text-rose-400"
                        )}
                      >
                        {myStep.status === "APPROVED"
                          ? t.approvals.youApproved
                          : t.approvals.youRejected}
                      </span>
                      {myStep.actedAt
                        ? ` ${t.approvals.atTime} ${formatDateTimeVi(myStep.actedAt)}`
                        : ""}
                    </p>
                  ) : null}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-200/70 pt-4 dark:border-slate-800">
                  <ApprovalStepperCompact steps={req.approvalSteps} />
                  <ChevronRight className="h-5 w-5 text-slate-400 transition-transform duration-150 group-hover:translate-x-1 group-hover:text-slate-800 dark:group-hover:text-white" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
