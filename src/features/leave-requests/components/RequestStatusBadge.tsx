import type { LeaveType, RequestStatus } from "@prisma/client";
import { cn } from "@/lib/utils";
import { getMessages, type Locale } from "@/lib/i18n";

const STATUS_CONFIG: Record<
  RequestStatus,
  {
    pillClass: string;
    dotClass: string;
  }
> = {
  PENDING: {
    pillClass:
      "bg-amber-500/15 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300",
    dotClass: "bg-amber-500",
  },
  APPROVED: {
    pillClass:
      "bg-emerald-500/15 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-300",
    dotClass: "bg-emerald-500",
  },
  REJECTED: {
    pillClass:
      "bg-rose-500/15 text-rose-900 dark:bg-rose-500/20 dark:text-rose-300",
    dotClass: "bg-rose-500",
  },
  CANCELLED: {
    pillClass:
      "bg-slate-500/15 text-slate-700 dark:bg-slate-700/60 dark:text-slate-300",
    dotClass: "bg-slate-400",
  },
};

export function RequestStatusBadge({
  status,
  lang = "vi",
}: {
  status: RequestStatus;
  lang?: Locale;
}) {
  const config = STATUS_CONFIG[status];
  const t = getMessages(lang);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold",
        config.pillClass
      )}
    >
      <span className={cn("h-2 w-2 rounded-full", config.dotClass)} />
      <span>{t.requestStatuses[status]}</span>
    </span>
  );
}

export function LeaveTypeBadge({
  leaveType,
  lang = "vi",
}: {
  leaveType: LeaveType;
  lang?: Locale;
}) {
  const t = getMessages(lang);

  return (
    <span className="inline-flex items-center rounded-lg bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700 dark:bg-brand-deep/50 dark:text-teal-300">
      {t.leaveTypes[leaveType]}
    </span>
  );
}
