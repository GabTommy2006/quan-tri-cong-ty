"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { RequestStatus } from "@prisma/client";
import { ChevronRight, Inbox } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDateVi } from "@/lib/format";
import {
  getMessages,
  translateDepartmentName,
  translateRoleName,
  type Locale,
} from "@/lib/i18n";
import { ApprovalStepperCompact } from "@/features/workflow/components/ApprovalStepper";
import type { LeaveRequestWithDetails } from "../types";
import { LeaveTypeBadge, RequestStatusBadge } from "./RequestStatusBadge";

type StatusFilter = "ALL" | RequestStatus;

interface CompanyMonitorBoardProps {
  requests: LeaveRequestWithDetails[];
  lang?: Locale;
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function CompanyMonitorBoard({
  requests,
  lang = "vi",
}: CompanyMonitorBoardProps) {
  const t = getMessages(lang);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [deptFilter, setDeptFilter] = useState<string>("ALL");

  const departments = useMemo(() => {
    const map = new Map<string, { code: string; name: string }>();
    for (const req of requests) {
      const dept = req.requester.department;
      if (!map.has(dept.code)) {
        map.set(dept.code, { code: dept.code, name: dept.name });
      }
    }
    return Array.from(map.values());
  }, [requests]);

  const stats = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejectedOrCancelled = 0;
    for (const req of requests) {
      if (req.status === "PENDING") pending++;
      else if (req.status === "APPROVED") approved++;
      else rejectedOrCancelled++;
    }
    return {
      total: requests.length,
      pending,
      approved,
      rejectedOrCancelled,
    };
  }, [requests]);

  const filteredRequests = useMemo(() => {
    return requests.filter((req) => {
      if (statusFilter !== "ALL" && req.status !== statusFilter) return false;
      if (deptFilter !== "ALL" && req.requester.department.code !== deptFilter) {
        return false;
      }
      return true;
    });
  }, [requests, statusFilter, deptFilter]);

  const statusTabs: { value: StatusFilter; label: string }[] = [
    { value: "ALL", label: t.requests.filters.ALL },
    { value: "PENDING", label: t.requests.filters.PENDING },
    { value: "APPROVED", label: t.requests.filters.APPROVED },
    { value: "REJECTED", label: t.requests.filters.REJECTED },
    { value: "CANCELLED", label: t.requests.filters.CANCELLED },
  ];

  return (
    <div className="space-y-6">
      {/* 4 Card thống kê tổng quan */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="surface-card p-5">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {t.monitor.stats.total}
          </p>
          <p className="tabular-nums mt-2 text-3xl font-extrabold text-slate-950 dark:text-white">
            {stats.total}
          </p>
        </div>

        <div className="surface-card p-5">
          <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
            {t.monitor.stats.pending}
          </p>
          <p className="tabular-nums mt-2 text-3xl font-extrabold text-amber-700 dark:text-amber-400">
            {stats.pending}
          </p>
        </div>

        <div className="surface-card p-5">
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            {t.monitor.stats.approved}
          </p>
          <p className="tabular-nums mt-2 text-3xl font-extrabold text-emerald-700 dark:text-emerald-400">
            {stats.approved}
          </p>
        </div>

        <div className="surface-card p-5">
          <p className="text-xs font-semibold text-rose-700 dark:text-rose-400">
            {t.monitor.stats.rejected}
          </p>
          <p className="tabular-nums mt-2 text-3xl font-extrabold text-rose-700 dark:text-rose-400">
            {stats.rejectedOrCancelled}
          </p>
        </div>
      </div>

      {/* Bộ lọc trạng thái & phòng ban */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {statusTabs.map((tab) => {
            const isSelected = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-semibold transition-all duration-150",
                  isSelected
                    ? "bg-[#18181B] text-white shadow-sm hover:bg-[#0F766E] dark:bg-[#0F766E] dark:hover:bg-[#0D9488]"
                    : "bg-white/85 text-slate-700 hover:bg-[#CCFBF1] hover:text-[#0F766E] dark:bg-[#191918] dark:text-slate-300 dark:hover:bg-[#134E4A]/50 dark:hover:text-white"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {departments.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDeptFilter("ALL")}
              className={cn(
                "rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors",
                deptFilter === "ALL"
                  ? "bg-[#0F766E] text-white"
                  : "bg-white/85 text-slate-600 hover:bg-[#CCFBF1] hover:text-[#0F766E] dark:bg-[#191918] dark:text-slate-300 dark:hover:bg-[#134E4A]/50 dark:hover:text-white"
              )}
            >
              {t.monitor.allDepartments}
            </button>
            {departments.map((dept) => {
              const isSelected = deptFilter === dept.code;
              return (
                <button
                  key={dept.code}
                  type="button"
                  onClick={() => setDeptFilter(dept.code)}
                  className={cn(
                    "rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors",
                    isSelected
                      ? "bg-[#0F766E] text-white"
                      : "bg-white/85 text-slate-600 hover:bg-[#CCFBF1] hover:text-[#0F766E] dark:bg-[#191918] dark:text-slate-300 dark:hover:bg-[#134E4A]/50 dark:hover:text-white"
                  )}
                >
                  {translateDepartmentName(dept.code, dept.name, lang)}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      {/* Lưới Card giám sát toàn công ty */}
      {filteredRequests.length === 0 ? (
        <div className="surface-card flex flex-col items-center justify-center px-8 py-20 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            <Inbox className="h-7 w-7" />
          </div>
          <p className="mt-5 text-base font-bold text-slate-900 dark:text-white">
            {t.monitor.empty}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filteredRequests.map((req) => {
            const currentStep = req.approvalSteps.find(
              (s) => s.status === "CURRENT"
            );

            return (
              <Link
                key={req.id}
                href={`/requests/${req.id}`}
                className="surface-card-interactive group flex flex-col justify-between p-6 sm:p-7"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#18181B] text-xs font-bold text-white dark:bg-[#0F766E]">
                        {getInitials(req.requester.name)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-base font-bold text-slate-950 dark:text-white">
                          {req.requester.name}
                        </p>
                        <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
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

                    <RequestStatusBadge status={req.status} lang={lang} />
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-baseline gap-2.5">
                      <p className="tabular-nums text-lg font-bold text-slate-950 dark:text-white">
                        {req.totalDays === 1
                          ? formatDateVi(req.startDate)
                          : `${formatDateVi(req.startDate)} – ${formatDateVi(req.endDate)}`}
                      </p>
                      <span className="tabular-nums rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        {req.totalDays} {t.requests.daysUnit}
                      </span>
                    </div>

                    <LeaveTypeBadge leaveType={req.leaveType} lang={lang} />
                  </div>

                  <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {req.reason}
                  </p>
                </div>

                <div className="mt-5 space-y-3 border-t border-slate-200/70 pt-4 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <ApprovalStepperCompact steps={req.approvalSteps} />
                    <ChevronRight className="h-5 w-5 shrink-0 text-slate-400 transition-transform duration-150 group-hover:translate-x-1 group-hover:text-slate-800 dark:group-hover:text-white" />
                  </div>

                  {currentStep && req.status === "PENDING" ? (
                    <p className="text-xs font-semibold text-[#0F766E] dark:text-teal-400">
                      {t.monitor.currentlyAt}{" "}
                      {translateRoleName(
                        currentStep.approverRole.code,
                        currentStep.approverRole.name,
                        lang
                      )}
                    </p>
                  ) : null}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
