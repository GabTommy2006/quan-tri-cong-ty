import { Check, Minus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDateTimeVi } from "@/lib/format";
import { getMessages, translateRoleName, type Locale } from "@/lib/i18n";
import type { LeaveRequestWithDetails } from "@/features/leave-requests/types";
import type { UserWithOrgContext } from "@/features/organization/types";

type StepItem = LeaveRequestWithDetails["approvalSteps"][number];

export function ApprovalStepperCompact({ steps }: { steps: StepItem[] }) {
  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Approval progress">
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;

        const chipClass = {
          APPROVED:
            "bg-emerald-500/15 text-emerald-900 font-bold dark:bg-emerald-500/20 dark:text-emerald-300",
          CURRENT: "bg-[#0F766E] text-white font-bold shadow-sm",
          REJECTED:
            "bg-rose-500/15 text-rose-900 font-bold dark:bg-rose-500/20 dark:text-rose-300",
          SKIPPED:
            "bg-slate-100 text-slate-400 line-through dark:bg-slate-800 dark:text-slate-500",
          WAITING:
            "bg-slate-100 text-slate-500 font-medium dark:bg-slate-800 dark:text-slate-400",
        }[step.status];

        return (
          <div key={step.id} className="flex items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs",
                chipClass
              )}
            >
              {step.status === "APPROVED" ? (
                <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" />
              ) : step.status === "REJECTED" ? (
                <X className="h-3.5 w-3.5 text-rose-700 dark:text-rose-300" />
              ) : null}
              <span>{step.approverRole.code}</span>
            </span>
            {!isLast ? (
              <span className="h-0.5 w-3 bg-slate-200 dark:bg-slate-700" />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

interface ApprovalStepperProps {
  steps: StepItem[];
  currentEligibleApprovers?: UserWithOrgContext[];
  lang?: Locale;
}

export function ApprovalStepper({
  steps,
  currentEligibleApprovers = [],
  lang = "vi",
}: ApprovalStepperProps) {
  const t = getMessages(lang);

  return (
    <ol className="space-y-0" aria-label={t.detail.timelineHeading}>
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;

        const nodeClass = {
          APPROVED: "bg-emerald-500 text-white",
          CURRENT: "bg-[#0F766E] text-white ring-4 ring-teal-500/25",
          REJECTED: "bg-rose-500 text-white ring-4 ring-rose-500/25",
          SKIPPED:
            "bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400",
          WAITING:
            "bg-slate-100 text-slate-500 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-700",
        }[step.status];

        const lineClass =
          step.status === "APPROVED" || step.status === "SKIPPED"
            ? "bg-emerald-400 dark:bg-emerald-600"
            : "bg-slate-200 dark:bg-slate-700";

        return (
          <li key={step.id} className="relative flex gap-4">
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  "tabular-nums flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold",
                  nodeClass
                )}
              >
                {step.status === "APPROVED" ? (
                  <Check className="h-4 w-4" />
                ) : step.status === "REJECTED" ? (
                  <X className="h-4 w-4" />
                ) : step.status === "SKIPPED" ? (
                  <Minus className="h-4 w-4" />
                ) : (
                  step.stepOrder
                )}
              </div>
              {!isLast ? (
                <div className={cn("my-2 w-0.5 flex-1 min-h-8", lineClass)} />
              ) : null}
            </div>

            <div className={cn("flex-1 pt-1", !isLast ? "pb-7" : "pb-1")}>
              <div className="flex items-baseline justify-between gap-3">
                <p
                  className={cn(
                    "text-base font-bold",
                    step.status === "WAITING" || step.status === "SKIPPED"
                      ? "text-slate-500 dark:text-slate-400"
                      : "text-slate-950 dark:text-white"
                  )}
                >
                  {translateRoleName(
                    step.approverRole.code,
                    step.approverRole.name,
                    lang
                  )}
                </p>
                <span
                  className={cn(
                    "text-xs font-bold",
                    step.status === "APPROVED" &&
                      "text-emerald-700 dark:text-emerald-400",
                    step.status === "CURRENT" &&
                      "text-teal-600 dark:text-teal-400",
                    step.status === "REJECTED" &&
                      "text-rose-600 dark:text-rose-400",
                    (step.status === "WAITING" || step.status === "SKIPPED") &&
                      "text-slate-400 dark:text-slate-500"
                  )}
                >
                  {t.stepStatuses[step.status]}
                </span>
              </div>

              {step.status === "CURRENT" && currentEligibleApprovers.length > 0 ? (
                <p className="mt-1 text-sm font-medium text-slate-700 dark:text-slate-300">
                  {t.detail.assigneePrefix}{" "}
                  {currentEligibleApprovers.map((u) => u.name).join(", ")}
                </p>
              ) : null}

              {step.actedBy && step.actedAt ? (
                <p className="tabular-nums mt-1 text-sm text-slate-600 dark:text-slate-400">
                  {step.actedBy.name} · {formatDateTimeVi(step.actedAt)}
                </p>
              ) : null}

              {step.comment ? (
                <p
                  className={cn(
                    "mt-2.5 rounded-xl px-3.5 py-2.5 text-sm leading-relaxed",
                    step.status === "REJECTED"
                      ? "bg-rose-500/10 font-medium text-rose-900 dark:bg-rose-950/50 dark:text-rose-200"
                      : "bg-slate-100/90 text-slate-700 dark:bg-slate-800/80 dark:text-slate-300"
                  )}
                >
                  {step.comment}
                </p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
