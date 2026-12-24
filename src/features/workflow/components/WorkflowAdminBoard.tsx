"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ApproverScope } from "@prisma/client";
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Copy,
  GitBranch,
  Info,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDateTimeVi } from "@/lib/format";
import { getMessages, translateRoleName, type Locale } from "@/lib/i18n";
import { CustomSelect } from "@/components/ui/CustomSelect";
import {
  activateWorkflowVersionAction,
  publishWorkflowVersionAction,
} from "../actions";
import type { WorkflowAdminData } from "../server/queries";

interface WorkflowAdminBoardProps {
  data: WorkflowAdminData;
  isAdmin: boolean;
  lang: Locale;
}

interface DraftStep {
  uid: string;
  name: string;
  approverRoleId: string;
  scope: ApproverScope;
}

function makeUid(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function buildDraftFromVersion(
  version: WorkflowAdminData["versions"][number] | undefined,
  fallbackRoleId: string
): {
  name: string;
  description: string;
  steps: DraftStep[];
} {
  if (!version) {
    return {
      name: "Quy trình phê duyệt đơn xin nghỉ phép",
      description: "",
      steps: [
        {
          uid: makeUid(),
          name: "Giám đốc phê duyệt",
          approverRoleId: fallbackRoleId,
          scope: ApproverScope.COMPANY_WIDE,
        },
      ],
    };
  }

  return {
    name: version.name,
    description: version.description ?? "",
    steps: version.steps.map((s) => ({
      uid: makeUid(),
      name: s.name,
      approverRoleId: s.approverRoleId,
      scope: s.scope,
    })),
  };
}

export function WorkflowAdminBoard({
  data,
  isAdmin,
  lang,
}: WorkflowAdminBoardProps) {
  const router = useRouter();
  const t = getMessages(lang);
  const [isPending, startTransition] = useTransition();
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const activeVersion = useMemo(
    () => data.versions.find((v) => v.isActive) ?? data.versions[0],
    [data.versions]
  );

  const nextVersionNumber = (data.versions[0]?.version ?? 0) + 1;
  const fallbackRoleId = data.roles[data.roles.length - 1]?.id ?? "";

  const initialDraft = buildDraftFromVersion(activeVersion, fallbackRoleId);
  const [workflowName, setWorkflowName] = useState(initialDraft.name);
  const [workflowDesc, setWorkflowDesc] = useState(initialDraft.description);
  const [steps, setSteps] = useState<DraftStep[]>(initialDraft.steps);

  const roleMap = useMemo(
    () => new Map(data.roles.map((r) => [r.id, r])),
    [data.roles]
  );

  const hasNonIncreasingLevels = useMemo(() => {
    for (let i = 1; i < steps.length; i++) {
      const prevLevel = roleMap.get(steps[i - 1].approverRoleId)?.level ?? 0;
      const currLevel = roleMap.get(steps[i].approverRoleId)?.level ?? 0;
      if (currLevel < prevLevel) return true;
    }
    return false;
  }, [steps, roleMap]);

  const roleOptions = useMemo(
    () =>
      data.roles.map((r) => ({
        value: r.id,
        label: translateRoleName(r.code, r.name, lang),
        badge: `${r.code} · L${r.level}`,
      })),
    [data.roles, lang]
  );

  const scopeOptions = useMemo(
    () => [
      {
        value: ApproverScope.SAME_DEPARTMENT,
        label: t.workflows.scopeSameDept,
      },
      {
        value: ApproverScope.COMPANY_WIDE,
        label: t.workflows.scopeCompanyWide,
      },
    ],
    [t.workflows.scopeCompanyWide, t.workflows.scopeSameDept]
  );

  function loadVersionIntoDraft(
    version: WorkflowAdminData["versions"][number] | undefined
  ) {
    const next = buildDraftFromVersion(version, fallbackRoleId);
    setWorkflowName(next.name);
    setWorkflowDesc(next.description);
    setSteps(next.steps);
    setFeedback(null);
  }

  function addStep() {
    if (steps.length >= 10) return;
    const defaultRole = data.roles[data.roles.length - 1];
    setSteps((prev) => [
      ...prev,
      {
        uid: makeUid(),
        name: defaultRole
          ? `${translateRoleName(defaultRole.code, defaultRole.name, lang)}`
          : "",
        approverRoleId: defaultRole?.id ?? fallbackRoleId,
        scope:
          defaultRole && defaultRole.level >= 4
            ? ApproverScope.COMPANY_WIDE
            : ApproverScope.SAME_DEPARTMENT,
      },
    ]);
  }

  function updateStep(uid: string, patch: Partial<Omit<DraftStep, "uid">>) {
    setSteps((prev) =>
      prev.map((step) => (step.uid === uid ? { ...step, ...patch } : step))
    );
  }

  function moveStep(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= steps.length) return;
    setSteps((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
  }

  function removeStep(uid: string) {
    if (steps.length <= 1) return;
    setSteps((prev) => prev.filter((s) => s.uid !== uid));
  }

  function handlePublish(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);

    startTransition(async () => {
      const res = await publishWorkflowVersionAction({
        name: workflowName,
        description: workflowDesc || null,
        steps: steps.map((s) => ({
          name: s.name,
          approverRoleId: s.approverRoleId,
          scope: s.scope,
        })),
      });

      if (res.success) {
        setFeedback({ type: "success", text: res.message ?? "OK" });
        router.refresh();
      } else {
        setFeedback({ type: "error", text: res.error ?? "Error" });
      }
    });
  }

  function handleActivate(workflowId: string) {
    setFeedback(null);
    setActivatingId(workflowId);
    startTransition(async () => {
      const res = await activateWorkflowVersionAction({ workflowId });
      setActivatingId(null);
      if (res.success) {
        setFeedback({ type: "success", text: res.message ?? "OK" });
        router.refresh();
      } else {
        setFeedback({ type: "error", text: res.error ?? "Error" });
      }
    });
  }

  const inputClass =
    "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-400 focus:border-brand disabled:opacity-60 dark:border-slate-700 dark:bg-surface-darkCanvas dark:text-white dark:placeholder:text-slate-500";

  return (
    <div className="space-y-8">
      {!isAdmin ? (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/85 px-5 py-3.5 text-sm font-medium text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/35 dark:text-amber-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>{t.adminApprovals.proposalModeBanner}</span>
        </div>
      ) : null}

      {/* Banner thông báo kết quả */}
      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={cn(
            "flex items-center justify-between gap-3 rounded-2xl border px-5 py-3.5 text-sm font-medium shadow-sm",
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50/95 text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-200"
              : "border-rose-200 bg-rose-50/95 text-rose-950 dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-200"
          )}
        >
          <span className="flex items-center gap-2.5">
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <AlertCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
            )}
            <span>{feedback.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Close"
            className="rounded-lg p-1 hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {/* PHẦN 1: TRÌNH THIẾT KẾ PHIÊN BẢN QUY TRÌNH MỚI */}
      <form
        onSubmit={handlePublish}
        className="surface-card space-y-6 p-6 sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-bold text-slate-950 dark:text-white">
              {t.workflows.builderHeading}
            </h2>
            <span className="tabular-nums rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-700 dark:bg-brand-deep/60 dark:text-teal-300">
              v{nextVersionNumber}
            </span>
          </div>

          <button
            type="button"
            disabled={isPending || !activeVersion}
            onClick={() => loadVersionIntoDraft(activeVersion)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-surface-canvas px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-brand hover:text-brand disabled:opacity-50 dark:border-slate-700 dark:bg-surface-darkCanvas dark:text-slate-300 dark:hover:border-teal-500 dark:hover:text-teal-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{t.workflows.loadActive}</span>
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
              {t.workflows.workflowName}
            </label>
            <input
              type="text"
              required
              value={workflowName}
              disabled={isPending}
              onChange={(e) => setWorkflowName(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
              {t.workflows.workflowDesc}
            </label>
            <input
              type="text"
              value={workflowDesc}
              disabled={isPending}
              onChange={(e) => setWorkflowDesc(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        {/* Danh sách các bước phê duyệt */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t.workflows.stepsHeading} ({steps.length})
            </h3>
            <button
              type="button"
              disabled={isPending || steps.length >= 10}
              onClick={addStep}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-soft px-3 py-1.5 text-xs font-bold text-brand transition-colors hover:bg-brand-tint disabled:opacity-50 dark:bg-brand-deep/50 dark:text-teal-300 dark:hover:bg-brand-deep"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{t.workflows.addStep}</span>
            </button>
          </div>

          <div className="space-y-3">
            {steps.map((step, index) => {
              const role = roleMap.get(step.approverRoleId);
              const activeUserCount = role?._count.users ?? 0;
              const isFinal = index === steps.length - 1;

              return (
                <div
                  key={step.uid}
                  className="rounded-2xl border border-surface-border bg-surface-canvas/65 p-4 transition-colors dark:border-surface-darkBorder dark:bg-surface-darkCanvas/70"
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                    {/* Số thứ tự + nút lên/xuống */}
                    <div className="flex items-center justify-between gap-2 lg:w-28 lg:shrink-0">
                      <div className="flex items-center gap-2">
                        <span className="tabular-nums flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-xs font-bold text-white">
                          {index + 1}
                        </span>
                        {isFinal ? (
                          <span className="rounded-md bg-teal-50 px-1.5 py-0.5 text-[10px] font-bold text-teal-700 dark:bg-brand-deep/60 dark:text-teal-300 lg:hidden">
                            {t.workflows.finalStepTag}
                          </span>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={isPending || index === 0}
                          onClick={() => moveStep(index, -1)}
                          aria-label={t.workflows.moveUp}
                          title={t.workflows.moveUp}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition-colors hover:border-brand hover:text-brand disabled:opacity-35 dark:border-slate-700 dark:bg-surface-darkCard dark:text-slate-300"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isPending || index === steps.length - 1}
                          onClick={() => moveStep(index, 1)}
                          aria-label={t.workflows.moveDown}
                          title={t.workflows.moveDown}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition-colors hover:border-brand hover:text-brand disabled:opacity-35 dark:border-slate-700 dark:bg-surface-darkCard dark:text-slate-300"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* 3 trường cấu hình bước */}
                    <div className="grid flex-1 gap-3 sm:grid-cols-3">
                      <input
                        type="text"
                        required
                        value={step.name}
                        disabled={isPending}
                        onChange={(e) =>
                          updateStep(step.uid, { name: e.target.value })
                        }
                        placeholder={t.workflows.stepNamePlaceholder}
                        aria-label={t.workflows.stepName}
                        className={inputClass}
                      />

                      <CustomSelect
                        value={step.approverRoleId}
                        disabled={isPending}
                        ariaLabel={t.workflows.approverRole}
                        onChange={(nextRoleId) =>
                          updateStep(step.uid, { approverRoleId: nextRoleId })
                        }
                        options={roleOptions}
                      />

                      <CustomSelect
                        value={step.scope}
                        disabled={isPending}
                        ariaLabel={t.workflows.scope}
                        onChange={(nextScope) =>
                          updateStep(step.uid, {
                            scope: nextScope as ApproverScope,
                          })
                        }
                        options={scopeOptions}
                      />
                    </div>

                    {/* Nút xóa bước */}
                    <div className="flex justify-end lg:shrink-0">
                      <button
                        type="button"
                        disabled={isPending || steps.length <= 1}
                        onClick={() => removeStep(step.uid)}
                        aria-label={t.workflows.removeStep}
                        title={t.workflows.removeStep}
                        className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-danger-soft hover:text-danger-hover disabled:opacity-30 dark:hover:bg-rose-950/60 dark:hover:text-rose-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Cảnh báo nếu chức vụ chưa có nhân sự hoạt động */}
                  {activeUserCount === 0 ? (
                    <div className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>{t.workflows.noActiveUsersWarning}</span>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>

        {/* Cảnh báo nếu cấp bậc giữa các bước không tăng dần */}
        {hasNonIncreasingLevels ? (
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/35 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>{t.workflows.levelOrderWarning}</span>
          </div>
        ) : null}

        {/* Ghi chú quy tắc versioning: chỉ áp dụng cho đơn tương lai */}
        <div className="flex items-start gap-2.5 rounded-xl border border-teal-200/80 bg-brand-soft px-4 py-3 text-xs font-medium text-brand dark:border-brand-deep dark:bg-brand-deep/35 dark:text-teal-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{t.workflows.versionRuleNotice}</span>
        </div>

        {/* Xem trước chuỗi luồng */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-surface-border pt-5 dark:border-surface-darkBorder">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-semibold text-slate-500 dark:text-slate-400">
              {t.workflows.flowPreview}:
            </span>
            {steps.map((step, idx) => {
              const role = roleMap.get(step.approverRoleId);
              return (
                <span key={step.uid} className="inline-flex items-center gap-1.5">
                  <span className="rounded-lg bg-brand-soft px-2 py-0.5 font-bold text-brand dark:bg-brand-deep/50 dark:text-teal-300">
                    {role?.code ?? "?"}
                  </span>
                  {idx < steps.length - 1 ? (
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  ) : null}
                </span>
              );
            })}
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center gap-2 rounded-xl bg-surface-ink px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand disabled:opacity-60 dark:bg-brand dark:hover:bg-brand-hover"
          >
            {isPending && !activatingId ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            <span>
              {isPending && !activatingId
                ? t.workflows.publishing
                : `${isAdmin ? t.workflows.publishButton : t.workflows.proposePublishButton} v${nextVersionNumber}`}
            </span>
          </button>
        </div>
      </form>

      {/* PHẦN 2: LỊCH SỬ PHIÊN BẢN QUY TRÌNH */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <GitBranch className="h-5 w-5 text-brand dark:text-teal-400" />
          <h2 className="text-lg font-bold text-slate-950 dark:text-white">
            {t.workflows.historyHeading} ({data.versions.length})
          </h2>
        </div>

        <div className="space-y-3.5">
          {data.versions.map((ver) => {
            const isActivatingThis = isPending && activatingId === ver.id;

            return (
              <div
                key={ver.id}
                className={cn(
                  "surface-card space-y-4 p-5 sm:p-6",
                  ver.isActive &&
                    "border-brand/45 ring-1 ring-brand/20 dark:border-teal-500/45 dark:ring-teal-500/20"
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="tabular-nums rounded-lg bg-surface-ink px-2.5 py-0.5 text-xs font-bold text-white dark:bg-brand">
                        v{ver.version}
                      </span>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold",
                          ver.isActive
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                        )}
                      >
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full",
                            ver.isActive ? "bg-emerald-500" : "bg-slate-400"
                          )}
                        />
                        {ver.isActive
                          ? t.workflows.activeBadge
                          : t.workflows.inactiveBadge}
                      </span>
                      <span className="tabular-nums text-xs font-medium text-slate-500 dark:text-slate-400">
                        · {ver._count.leaveRequests} {t.workflows.requestCount}
                      </span>
                      <span className="tabular-nums text-xs text-slate-400 dark:text-slate-500">
                        · {formatDateTimeVi(ver.createdAt)}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-950 dark:text-white">
                      {ver.name}
                    </h3>
                    {ver.description ? (
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        {ver.description}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => loadVersionIntoDraft(ver)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-brand hover:text-brand disabled:opacity-50 dark:border-slate-700 dark:bg-surface-darkCanvas dark:text-slate-300 dark:hover:border-teal-500 dark:hover:text-teal-300"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>{t.workflows.useAsDraft}</span>
                    </button>

                    {!ver.isActive ? (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleActivate(ver.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-50"
                      >
                        {isActivatingThis ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {isAdmin
                            ? t.workflows.activateButton
                            : t.workflows.proposeActivateButton}
                        </span>
                      </button>
                    ) : null}
                  </div>
                </div>

                {/* Chuỗi các bước của phiên bản */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {ver.steps.map((s, idx) => (
                    <div
                      key={s.id}
                      className="inline-flex items-center gap-2"
                    >
                      <div className="flex items-center gap-2 rounded-xl border border-surface-border bg-surface-canvas px-3 py-1.5 text-xs dark:border-surface-darkBorder dark:bg-surface-darkCanvas">
                        <span className="tabular-nums font-bold text-brand dark:text-teal-400">
                          {s.stepOrder}.
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {s.name}
                        </span>
                        <span className="rounded-md bg-white px-1.5 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-surface-darkCard dark:text-slate-300">
                          {s.approverRole.code}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {s.scope === ApproverScope.SAME_DEPARTMENT
                            ? t.workflows.scopeSameDept
                            : t.workflows.scopeCompanyWide}
                        </span>
                      </div>
                      {idx < ver.steps.length - 1 ? (
                        <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
