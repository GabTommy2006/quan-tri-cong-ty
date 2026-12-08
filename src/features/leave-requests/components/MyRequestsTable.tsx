"use client";

import { useState } from "react";
import Link from "next/link";
import type { RequestStatus } from "@prisma/client";
import { ChevronRight, FileText, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDateVi } from "@/lib/format";
import { getMessages, type Locale } from "@/lib/i18n";
import { ApprovalStepperCompact } from "@/features/workflow/components/ApprovalStepper";
import type { LeaveRequestWithDetails } from "../types";
import { LeaveTypeBadge, RequestStatusBadge } from "./RequestStatusBadge";

type FilterValue = "ALL" | RequestStatus;

export function MyRequestsTable({
  requests,
  lang = "vi",
}: {
  requests: LeaveRequestWithDetails[];
  lang?: Locale;
}) {
  const [selectedFilter, setSelectedFilter] = useState<FilterValue>("ALL");
  const t = getMessages(lang);

  const filterTabs: { value: FilterValue; label: string }[] = [
    { value: "ALL", label: t.requests.filters.ALL },
    { value: "PENDING", label: t.requests.filters.PENDING },
    { value: "APPROVED", label: t.requests.filters.APPROVED },
    { value: "REJECTED", label: t.requests.filters.REJECTED },
    { value: "CANCELLED", label: t.requests.filters.CANCELLED },
  ];

  const filteredRequests =
    selectedFilter === "ALL"
      ? requests
      : requests.filter((req) => req.status === selectedFilter);

  const countByStatus = (filter: FilterValue) =>
    filter === "ALL"
      ? requests.length
      : requests.filter((req) => req.status === filter).length;

  if (requests.length === 0) {
    return (
      <div className="surface-card flex flex-col items-center justify-center px-8 py-20 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-[#134E4A]/50 dark:text-teal-300">
          <FileText className="h-7 w-7" />
        </div>
        <p className="mt-5 text-lg font-bold text-slate-950 dark:text-white">
          {t.requests.emptyTitle}
        </p>
        <Link
          href="/requests/new"
          className="mt-6 inline-flex items-center gap-2.5 rounded-xl bg-[#18181B] px-6 py-3.5 text-[15px] font-semibold text-white shadow-md shadow-slate-900/15 transition-all duration-150 hover:bg-[#0F766E] hover:shadow-lg dark:bg-[#0F766E] dark:hover:bg-[#0D9488]"
        >
          <Plus className="h-5 w-5" />
          <span>{t.requests.newButton}</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        {filterTabs.map((tab) => {
          const count = countByStatus(tab.value);
          const isSelected = selectedFilter === tab.value;

          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => setSelectedFilter(tab.value)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-150",
                isSelected
                  ? "bg-[#18181B] text-white shadow-sm hover:bg-[#0F766E] dark:bg-[#0F766E] dark:hover:bg-[#0D9488]"
                  : "bg-white/85 text-slate-700 hover:bg-[#CCFBF1] hover:text-[#0F766E] dark:bg-[#191918] dark:text-slate-300 dark:hover:bg-[#134E4A]/50 dark:hover:text-white"
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  "tabular-nums rounded-full px-2 py-0.5 text-xs",
                  isSelected
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {filteredRequests.length === 0 ? (
        <div className="surface-card px-8 py-16 text-center text-base text-slate-500 dark:text-slate-400">
          {t.requests.emptyFilter}
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filteredRequests.map((req) => (
            <Link
              key={req.id}
              href={`/requests/${req.id}`}
              className="surface-card-interactive group flex flex-col justify-between p-6 sm:p-7"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <LeaveTypeBadge leaveType={req.leaveType} lang={lang} />
                  <RequestStatusBadge status={req.status} lang={lang} />
                </div>

                <div className="mt-4 flex items-baseline justify-between gap-3">
                  <p className="tabular-nums text-xl font-bold text-slate-950 dark:text-white">
                    {req.totalDays === 1
                      ? formatDateVi(req.startDate)
                      : `${formatDateVi(req.startDate)} – ${formatDateVi(req.endDate)}`}
                  </p>
                  <span className="tabular-nums shrink-0 rounded-xl bg-slate-100 px-3 py-1 text-sm font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                    {req.totalDays} {t.requests.daysUnit}
                  </span>
                </div>

                <p className="mt-3 line-clamp-2 text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
                  {req.reason}
                </p>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-slate-200/70 pt-4 dark:border-slate-800">
                <ApprovalStepperCompact steps={req.approvalSteps} />
                <ChevronRight className="h-5 w-5 text-slate-400 transition-transform duration-150 group-hover:translate-x-1 group-hover:text-slate-800 dark:group-hover:text-white" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
