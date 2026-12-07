import type { ApprovalStepStatus } from "@prisma/client";
import { Check, Minus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDateTimeVi } from "@/lib/format";
import type { LeaveRequestWithDetails } from "@/features/leave-requests/types";
import type { UserWithOrgContext } from "@/features/organization/types";

type StepItem = LeaveRequestWithDetails["approvalSteps"][number];

/**
 * Chuỗi tiến trình 4 cấp rõ nét đặt ở chân mỗi Card đơn nghỉ phép.
 */
export function ApprovalStepperCompact({ steps }: { steps: StepItem[] }) {
  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Tiến trình duyệt">
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;

        const chipClass = {
          APPROVED: "bg-emerald-500/15 text-emerald-900 font-bold",
          CURRENT: "bg-indigo-600 text-white font-bold shadow-sm",
          REJECTED: "bg-rose-500/15 text-rose-900 font-bold",
          SKIPPED: "bg-slate-100 text-slate-400 line-through",
          WAITING: "bg-slate-100 text-slate-500 font-medium",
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
                <Check className="h-3.5 w-3.5 text-emerald-700" />
              ) : step.status === "REJECTED" ? (
                <X className="h-3.5 w-3.5 text-rose-700" />
              ) : null}
              <span>{step.approverRole.code}</span>
            </span>
            {!isLast ? <span className="h-0.5 w-3 bg-slate-200" /> : null}
          </div>
        );
      })}
    </div>
  );
}

interface ApprovalStepperProps {
  steps: StepItem[];
  currentEligibleApprovers?: UserWithOrgContext[];
}

const MINIMAL_STEP_STATUS: Record<ApprovalStepStatus, string> = {
  APPROVED: "Đã duyệt",
  CURRENT: "Đang chờ",
  WAITING: "Chờ lượt",
  REJECTED: "Từ chối",
  SKIPPED: "Bỏ qua",
};

/**
 * Timeline dọc cỡ lớn, rõ nét cho trang Chi tiết đơn.
 */
export function ApprovalStepper({
  steps,
  currentEligibleApprovers = [],
}: ApprovalStepperProps) {
  return (
    <ol className="space-y-0" aria-label="Tiến trình phê duyệt">
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;

        const nodeClass = {
          APPROVED: "bg-emerald-500 text-white",
          CURRENT: "bg-indigo-600 text-white ring-4 ring-indigo-500/20",
          REJECTED: "bg-rose-500 text-white ring-4 ring-rose-500/20",
          SKIPPED: "bg-slate-200 text-slate-500",
          WAITING: "bg-slate-100 text-slate-500 ring-1 ring-slate-200",
        }[step.status];

        const lineClass =
          step.status === "APPROVED" || step.status === "SKIPPED"
            ? "bg-emerald-400"
            : "bg-slate-200";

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
                      ? "text-slate-500"
                      : "text-slate-950"
                  )}
                >
                  {step.approverRole.name}
                </p>
                <span
                  className={cn(
                    "text-xs font-bold",
                    step.status === "APPROVED" && "text-emerald-700",
                    step.status === "CURRENT" && "text-indigo-600",
                    step.status === "REJECTED" && "text-rose-600",
                    (step.status === "WAITING" || step.status === "SKIPPED") &&
                      "text-slate-400"
                  )}
                >
                  {MINIMAL_STEP_STATUS[step.status]}
                </span>
              </div>

              {step.status === "CURRENT" && currentEligibleApprovers.length > 0 ? (
                <p className="mt-1 text-sm font-medium text-slate-700">
                  Phụ trách: {currentEligibleApprovers.map((u) => u.name).join(", ")}
                </p>
              ) : null}

              {step.actedBy && step.actedAt ? (
                <p className="tabular-nums mt-1 text-sm text-slate-600">
                  {step.actedBy.name} · {formatDateTimeVi(step.actedAt)}
                </p>
              ) : null}

              {step.comment ? (
                <p
                  className={cn(
                    "mt-2.5 rounded-xl px-3.5 py-2.5 text-sm leading-relaxed",
                    step.status === "REJECTED"
                      ? "bg-rose-500/10 font-medium text-rose-900"
                      : "bg-slate-100/90 text-slate-700"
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
