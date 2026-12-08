"use client";

import { useState } from "react";
import Link from "next/link";
import type { RequestStatus } from "@prisma/client";
import { ChevronRight, FileText, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDateVi } from "@/lib/format";
import { ApprovalStepperCompact } from "@/features/workflow/components/ApprovalStepper";
import type { LeaveRequestWithDetails } from "../types";
import { LeaveTypeBadge, RequestStatusBadge } from "./RequestStatusBadge";

type FilterValue = "ALL" | RequestStatus;

const FILTER_TABS: { value: FilterValue; label: string }[] = [
  { value: "ALL", label: "Tất cả" },
  { value: "PENDING", label: "Chờ duyệt" },
  { value: "APPROVED", label: "Đã duyệt" },
  { value: "REJECTED", label: "Từ chối" },
  { value: "CANCELLED", label: "Đã hủy" },
];

export function MyRequestsTable({
  requests,
}: {
  requests: LeaveRequestWithDetails[];
}) {
  const [selectedFilter, setSelectedFilter] = useState<FilterValue>("ALL");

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
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <FileText className="h-7 w-7" />
        </div>
        <p className="mt-5 text-lg font-bold text-slate-950">
          Chưa có đơn nghỉ phép nào
        </p>
          <Link
            href="/requests/new"
            className="mt-6 inline-flex items-center gap-2.5 rounded-xl bg-[#0F172A] px-6 py-3.5 text-[15px] font-semibold text-white shadow-md shadow-slate-900/15 transition-all duration-150 hover:bg-[#1D4ED8] hover:shadow-lg"
          >
          <Plus className="h-5 w-5" />
          <span>Tạo đơn mới</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Thanh lọc cỡ lớn, dễ bấm */}
      <div className="flex flex-wrap items-center gap-2">
        {FILTER_TABS.map((tab) => {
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
                  ? "bg-[#0F172A] text-white shadow-sm hover:bg-[#1D4ED8]"
                  : "bg-white/85 text-slate-700 hover:bg-[#DBEAFE] hover:text-[#1D4ED8]"
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  "tabular-nums rounded-full px-2 py-0.5 text-xs",
                  isSelected
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-slate-600"
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Lưới Card đơn nghỉ phép to, thoáng */}
      {filteredRequests.length === 0 ? (
        <div className="surface-card px-8 py-16 text-center text-base text-slate-500">
          Không có đơn nào trong mục này.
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
                  <LeaveTypeBadge leaveType={req.leaveType} />
                  <RequestStatusBadge status={req.status} />
                </div>

                <div className="mt-4 flex items-baseline justify-between gap-3">
                  <p className="tabular-nums text-xl font-bold text-slate-950">
                    {req.totalDays === 1
                      ? formatDateVi(req.startDate)
                      : `${formatDateVi(req.startDate)} – ${formatDateVi(req.endDate)}`}
                  </p>
                  <span className="tabular-nums shrink-0 rounded-xl bg-slate-100 px-3 py-1 text-sm font-bold text-slate-800">
                    {req.totalDays} ngày
                  </span>
                </div>

                <p className="mt-3 line-clamp-2 text-[15px] leading-relaxed text-slate-600">
                  {req.reason}
                </p>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-slate-200/70 pt-4">
                <ApprovalStepperCompact steps={req.approvalSteps} />
                <ChevronRight className="h-5 w-5 text-slate-400 transition-transform duration-150 group-hover:translate-x-1 group-hover:text-slate-800" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
