import type { LeaveType, RequestStatus } from "@prisma/client";
import { cn } from "@/lib/utils";
import { LEAVE_TYPE_LABELS, REQUEST_STATUS_LABELS } from "../types";

const STATUS_CONFIG: Record<
  RequestStatus,
  {
    pillClass: string;
    dotClass: string;
  }
> = {
  PENDING: {
    pillClass: "bg-amber-500/15 text-amber-900",
    dotClass: "bg-amber-500",
  },
  APPROVED: {
    pillClass: "bg-emerald-500/15 text-emerald-900",
    dotClass: "bg-emerald-500",
  },
  REJECTED: {
    pillClass: "bg-rose-500/15 text-rose-900",
    dotClass: "bg-rose-500",
  },
  CANCELLED: {
    pillClass: "bg-slate-500/15 text-slate-700",
    dotClass: "bg-slate-400",
  },
};

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  const config = STATUS_CONFIG[status];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold",
        config.pillClass
      )}
    >
      <span className={cn("h-2 w-2 rounded-full", config.dotClass)} />
      <span>{REQUEST_STATUS_LABELS[status]}</span>
    </span>
  );
}

export function LeaveTypeBadge({ leaveType }: { leaveType: LeaveType }) {
  return (
    <span className="inline-flex items-center rounded-lg bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
      {LEAVE_TYPE_LABELS[leaveType]}
    </span>
  );
}
