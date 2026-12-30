"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Info,
  Loader2,
  Lock,
  MapPin,
  Phone,
  Plus,
  Save,
  ShieldCheck,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDateVi } from "@/lib/format";
import { CustomSelect } from "@/components/ui/CustomSelect";
import {
  getMessages,
  translateDepartmentName,
  translateRoleName,
  type Locale,
} from "@/lib/i18n";
import {
  createDepartmentAction,
  createRoleAction,
  updateDepartmentAction,
  updateRoleAction,
} from "../actions";
import {
  BOD_DEPARTMENT_CODE,
  LOCKED_ROLE_CODES,
  ROLE_CODES,
  SYSTEM_ROLE_CODES,
  TOP_PRIVILEGED_ROLE_CODES,
} from "../types";
import type { OrganizationAdminData } from "../server/queries";
import { CreateUserModal, UserProfileModal } from "./UserProfileModal";

interface OrganizationAdminBoardProps {
  currentUserId: string;
  currentUserRoleCode: string;
  data: OrganizationAdminData;
  lang: Locale;
}

type AdminTab = "USERS" | "DEPARTMENTS" | "ROLES";

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function OrganizationAdminBoard({
  currentUserId,
  currentUserRoleCode,
  data,
  lang,
}: OrganizationAdminBoardProps) {
  const router = useRouter();
  const t = getMessages(lang);
  const isSystemAdminActor = currentUserRoleCode === ROLE_CODES.ADMIN;
  const assignableRoles = isSystemAdminActor
    ? data.roles
    : data.roles.filter((r) => !TOP_PRIVILEGED_ROLE_CODES.has(r.code));
  const assignableDepartments = isSystemAdminActor
    ? data.departments
    : data.departments.filter((d) => d.code !== BOD_DEPARTMENT_CODE);
  const defaultNewRole =
    assignableRoles.find((r) => r.code === ROLE_CODES.EMPLOYEE) ??
    assignableRoles.find((r) => r.code !== ROLE_CODES.ADMIN) ??
    assignableRoles[0];
  const defaultNewDept = assignableDepartments[0] ?? data.departments[0];

  const coreUsers = data.users.filter((u) => LOCKED_ROLE_CODES.has(u.role.code));
  const regularUsers = data.users.filter(
    (u) => !LOCKED_ROLE_CODES.has(u.role.code)
  );
  const coreRoles = data.roles.filter((r) => LOCKED_ROLE_CODES.has(r.code));
  const regularRoles = data.roles.filter((r) => !LOCKED_ROLE_CODES.has(r.code));

  const [activeTab, setActiveTab] = useState<AdminTab>("USERS");
  const [isCreateUserOpen, setIsCreateUserOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const selectedUser = selectedUserId
    ? (data.users.find((u) => u.id === selectedUserId) ?? null)
    : null;

  // Form tạo Phòng ban mới
  const [newDeptCode, setNewDeptCode] = useState("");
  const [newDeptName, setNewDeptName] = useState("");
  const [newDeptParentId, setNewDeptParentId] = useState("");

  // Form tạo Chức vụ mới
  const [newRoleCode, setNewRoleCode] = useState("");
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleLevel, setNewRoleLevel] = useState("2");
  const [newRoleDesc, setNewRoleDesc] = useState("");

  function showResult(result: { success: boolean; message?: string; error?: string }) {
    if (result.success) {
      setFeedback({ type: "success", text: result.message ?? "OK" });
      router.refresh();
    } else {
      setFeedback({ type: "error", text: result.error ?? "Error" });
    }
  }

  function handleCreateDepartment(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await createDepartmentAction({
        code: newDeptCode,
        name: newDeptName,
        parentId: newDeptParentId || null,
      });
      showResult(res);
      if (res.success) {
        setNewDeptCode("");
        setNewDeptName("");
        setNewDeptParentId("");
      }
    });
  }

  function handleCreateRole(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await createRoleAction({
        code: newRoleCode,
        name: newRoleName,
        level: Number(newRoleLevel),
        description: newRoleDesc || null,
      });
      showResult(res);
      if (res.success) {
        setNewRoleCode("");
        setNewRoleName("");
        setNewRoleLevel("2");
        setNewRoleDesc("");
      }
    });
  }

  const inputClass =
    "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-400 focus:border-brand disabled:opacity-60 dark:border-slate-700 dark:bg-surface-darkCanvas dark:text-white dark:placeholder:text-slate-500";

  return (
    <div className="space-y-6">
      {!isSystemAdminActor ? (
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

      {/* Thanh chuyển 3 tab */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            {
              key: "USERS" as const,
              label: t.organization.tabs.users,
              count: data.users.length,
              icon: Users,
            },
            {
              key: "DEPARTMENTS" as const,
              label: t.organization.tabs.departments,
              count: data.departments.length,
              icon: Building2,
            },
            {
              key: "ROLES" as const,
              label: t.organization.tabs.roles,
              count: data.roles.length,
              icon: Briefcase,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-150",
                isSelected
                  ? "bg-surface-ink text-white shadow-sm hover:bg-brand dark:bg-brand dark:hover:bg-brand-hover"
                  : "bg-white/85 text-slate-700 hover:bg-brand-tint hover:text-brand dark:bg-surface-darkCard dark:text-slate-300 dark:hover:bg-brand-deep/50 dark:hover:text-white"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
              <span
                className={cn(
                  "tabular-nums rounded-full px-2 py-0.5 text-xs",
                  isSelected
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                )}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: QUẢN LÝ NHÂN SỰ (DANH SÁCH GỌN + POPUP MODAL HỒ SƠ) */}
      {activeTab === "USERS" ? (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setIsCreateUserOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-surface-ink px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand dark:bg-brand dark:hover:bg-brand-hover"
            >
              <Plus className="h-4 w-4" />
              <span>{t.organization.users.addHeading}</span>
            </button>
          </div>

          {/* Nhóm 1: Quản trị & Lãnh đạo cấp cao (Cố định vai trò) */}
          {coreUsers.length > 0 ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 px-1">
                <ShieldCheck className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                  {t.organization.users.coreGroupHeading} ({coreUsers.length})
                </h3>
              </div>
              <div className="grid gap-3.5 md:grid-cols-2">
                {coreUsers.map((user) => (
                  <UserSummaryRow
                    key={user.id}
                    user={user}
                    isSelf={user.id === currentUserId}
                    isSystemAdminActor={isSystemAdminActor}
                    lang={lang}
                    onOpen={() => setSelectedUserId(user.id)}
                  />
                ))}
              </div>
            </div>
          ) : null}

          {/* Nhóm 2: Nhân sự & Quản lý cấp phòng ban */}
          {regularUsers.length > 0 ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 px-1 pt-2">
                <Users className="h-4 w-4 text-brand dark:text-teal-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t.organization.users.regularGroupHeading} (
                  {regularUsers.length})
                </h3>
              </div>
              <div className="grid gap-3.5 md:grid-cols-2">
                {regularUsers.map((user) => (
                  <UserSummaryRow
                    key={user.id}
                    user={user}
                    isSelf={user.id === currentUserId}
                    isSystemAdminActor={isSystemAdminActor}
                    lang={lang}
                    onOpen={() => setSelectedUserId(user.id)}
                  />
                ))}
              </div>
            </div>
          ) : null}

          <CreateUserModal
            isOpen={isCreateUserOpen}
            onClose={() => setIsCreateUserOpen(false)}
            isSystemAdminActor={isSystemAdminActor}
            departments={assignableDepartments}
            roles={assignableRoles}
            defaultDeptId={defaultNewDept?.id ?? ""}
            defaultRoleId={defaultNewRole?.id ?? ""}
            lang={lang}
            inputClass={inputClass}
            onResult={showResult}
          />

          <UserProfileModal
            key={selectedUser ? `${selectedUser.id}-${selectedUser.name}-${selectedUser.departmentId}-${selectedUser.roleId}-${selectedUser.isActive}-${selectedUser.phone ?? ""}-${selectedUser.gender ?? ""}-${selectedUser.placeOfBirth ?? ""}-${selectedUser.hometown ?? ""}-${selectedUser.residenceAddress ?? ""}-${selectedUser.annualLeaveQuota}` : "none"}
            user={selectedUser}
            onClose={() => setSelectedUserId(null)}
            isSelf={selectedUser?.id === currentUserId}
            isSystemAdminActor={isSystemAdminActor}
            departments={assignableDepartments}
            roles={data.roles}
            assignableRoles={assignableRoles}
            lang={lang}
            inputClass={inputClass}
            onResult={showResult}
          />
        </div>
      ) : null}

      {/* TAB 2: QUẢN LÝ PHÒNG BAN */}
      {activeTab === "DEPARTMENTS" ? (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateDepartment}
            className="surface-card space-y-5 p-6 sm:p-7"
          >
            <h2 className="text-base font-bold text-slate-950 dark:text-white">
              {t.organization.departments.addHeading}
            </h2>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.organization.departments.code}
                </label>
                <input
                  type="text"
                  required
                  value={newDeptCode}
                  disabled={isPending}
                  onChange={(e) => setNewDeptCode(e.target.value.toUpperCase())}
                  placeholder="MKT"
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.organization.departments.name}
                </label>
                <input
                  type="text"
                  required
                  value={newDeptName}
                  disabled={isPending}
                  onChange={(e) => setNewDeptName(e.target.value)}
                  placeholder="Phòng Marketing"
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.organization.departments.parent}
                </label>
                <CustomSelect
                  value={newDeptParentId}
                  disabled={isPending}
                  ariaLabel={t.organization.departments.parent}
                  onChange={setNewDeptParentId}
                  options={[
                    { value: "", label: t.organization.departments.noParent },
                    ...data.departments.map((d) => ({
                      value: d.id,
                      label: translateDepartmentName(d.code, d.name, lang),
                      badge: d.code,
                    })),
                  ]}
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-2 rounded-xl bg-surface-ink px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand disabled:opacity-60 dark:bg-brand dark:hover:bg-brand-hover"
              >
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                <span>{t.organization.departments.createButton}</span>
              </button>
            </div>
          </form>

          <div className="grid gap-4 md:grid-cols-2">
            {data.departments.map((dept) => (
              <DepartmentRowCard
                key={`${dept.id}-${dept.name}-${dept.parentId ?? ""}`}
                dept={dept}
                isSystemAdminActor={isSystemAdminActor}
                allDepartments={data.departments}
                lang={lang}
                inputClass={inputClass}
                onResult={showResult}
              />
            ))}
          </div>
        </div>
      ) : null}

      {/* TAB 3: QUẢN LÝ CHỨC VỤ */}
      {activeTab === "ROLES" ? (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateRole}
            className="surface-card space-y-5 p-6 sm:p-7"
          >
            <h2 className="text-base font-bold text-slate-950 dark:text-white">
              {t.organization.roles.addHeading}
            </h2>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.organization.roles.code}
                </label>
                <input
                  type="text"
                  required
                  value={newRoleCode}
                  disabled={isPending}
                  onChange={(e) => setNewRoleCode(e.target.value.toUpperCase())}
                  placeholder="TK"
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.organization.roles.name}
                </label>
                <input
                  type="text"
                  required
                  value={newRoleName}
                  disabled={isPending}
                  onChange={(e) => setNewRoleName(e.target.value)}
                  placeholder="Trưởng khối"
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.organization.roles.level}
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={99}
                  value={newRoleLevel}
                  disabled={isPending}
                  onChange={(e) => setNewRoleLevel(e.target.value)}
                  className={cn(inputClass, "tabular-nums")}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t.organization.roles.description}
                </label>
                <input
                  type="text"
                  value={newRoleDesc}
                  disabled={isPending}
                  onChange={(e) => setNewRoleDesc(e.target.value)}
                  placeholder="Quản lý cấp khối"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-2 rounded-xl bg-surface-ink px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand disabled:opacity-60 dark:bg-brand dark:hover:bg-brand-hover"
              >
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                <span>{t.organization.roles.createButton}</span>
              </button>
            </div>
          </form>

          {/* Nhóm 1: Chức vụ trọng yếu (Khóa cố định) */}
          {coreRoles.length > 0 ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 px-1">
                <ShieldCheck className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                  {t.organization.roles.coreGroupHeading} ({coreRoles.length})
                </h3>
              </div>
              <div className="grid gap-4 md:grid-cols-3">
                {coreRoles.map((role) => (
                  <RoleRowCard
                    key={`${role.id}-${role.name}-${role.level}-${role.description ?? ""}`}
                    role={role}
                    isSystemAdminActor={isSystemAdminActor}
                    lang={lang}
                    inputClass={inputClass}
                    onResult={showResult}
                  />
                ))}
              </div>
            </div>
          ) : null}

          {/* Nhóm 2: Chức vụ vận hành & tùy chỉnh */}
          {regularRoles.length > 0 ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 px-1 pt-2">
                <Briefcase className="h-4 w-4 text-brand dark:text-teal-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t.organization.roles.regularGroupHeading} (
                  {regularRoles.length})
                </h3>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {regularRoles.map((role) => (
                  <RoleRowCard
                    key={`${role.id}-${role.name}-${role.level}-${role.description ?? ""}`}
                    role={role}
                    isSystemAdminActor={isSystemAdminActor}
                    lang={lang}
                    inputClass={inputClass}
                    onResult={showResult}
                  />
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

// ==========================================
// SUB-COMPONENTS: TỪNG CARD CHỈNH SỬA TRỰC TIẾP
// ==========================================

function UserSummaryRow({
  user,
  isSelf,
  isSystemAdminActor,
  lang,
  onOpen,
}: {
  user: OrganizationAdminData["users"][number];
  isSelf: boolean;
  isSystemAdminActor: boolean;
  lang: Locale;
  onOpen: () => void;
}) {
  const t = getMessages(lang);
  const isCoreAccount = LOCKED_ROLE_CODES.has(user.role.code);
  const isAdminAccount = user.role.code === ROLE_CODES.ADMIN;
  const isReadOnly = !isSystemAdminActor && isCoreAccount;

  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "surface-card-interactive group flex w-full flex-col gap-4 p-5 text-left sm:p-6",
        isCoreAccount &&
          "border-l-4 border-l-amber-500 bg-amber-50/25 dark:border-l-amber-500 dark:bg-amber-950/15",
        !user.isActive && "opacity-70"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3.5">
          <div
            className={cn(
              "flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl text-[15px] font-bold text-white",
              !user.isActive
                ? "bg-slate-400 dark:bg-slate-700"
                : isCoreAccount
                  ? "bg-warning-hover dark:bg-warning"
                  : "bg-brand"
            )}
          >
            {user.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="h-full w-full object-cover"
              />
            ) : (
              getInitials(user.name)
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="truncate text-base font-bold text-slate-950 dark:text-white">
                {user.name}
              </p>
              <span className="tabular-nums rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {user.employeeCode}
              </span>
              {isSelf ? (
                <span className="rounded-md bg-teal-50 px-2 py-0.5 text-xs font-bold text-teal-700 dark:bg-brand-deep/60 dark:text-teal-300">
                  {t.organization.users.selfTag}
                </span>
              ) : null}
              {isCoreAccount ? (
                <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
                  <Lock className="h-3 w-3" />
                  {isAdminAccount
                    ? t.organization.roles.lockedTag
                    : t.organization.roles.adminOnlyTag}
                </span>
              ) : null}
            </div>
            <p className="mt-0.5 truncate text-[13px] text-slate-500 dark:text-slate-400">
              {user.email}
            </p>
          </div>
        </div>

        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold",
            user.isActive
              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
              : "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
          )}
        >
          <span
            className={cn(
              "h-2 w-2 rounded-full",
              user.isActive ? "bg-emerald-500" : "bg-rose-500"
            )}
          />
          {user.isActive
            ? t.organization.users.active
            : t.organization.users.inactive}
        </span>
      </div>

      {/* Phòng ban + Chức vụ */}
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <span className="rounded-lg bg-surface-canvas px-3 py-1 font-semibold text-slate-700 dark:bg-surface-darkMuted dark:text-slate-200">
          {translateDepartmentName(
            user.department.code,
            user.department.name,
            lang
          )}
        </span>
        <span
          className={cn(
            "rounded-lg px-3 py-1 font-bold",
            isCoreAccount
              ? "bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300"
              : "bg-teal-50 text-brand dark:bg-brand-deep/50 dark:text-teal-300"
          )}
        >
          {translateRoleName(user.role.code, user.role.name, lang)} ({user.role.code})
        </span>
      </div>

      {/* Thông tin cá nhân hiển thị trực tiếp trên thẻ (lưới 2 - 2 - 2 cân đối) */}
      <dl className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-200/70 bg-surface-canvas/60 px-4 py-3 text-[13px] dark:border-slate-800 dark:bg-surface-darkCanvas/60 sm:grid-cols-2">
        <div className="flex items-center gap-2 min-w-0">
          <Phone className="h-4 w-4 shrink-0 text-slate-400" />
          <dt className="shrink-0 text-slate-500 dark:text-slate-400">
            {t.organization.users.phone}:
          </dt>
          <dd
            className={cn(
              "tabular-nums truncate font-semibold",
              user.phone
                ? "text-slate-800 dark:text-slate-200"
                : "font-normal italic text-slate-400 dark:text-slate-500"
            )}
          >
            {user.phone || t.organization.users.notProvided}
          </dd>
        </div>

        <div className="flex items-center gap-2 min-w-0">
          <UserRound className="h-4 w-4 shrink-0 text-slate-400" />
          <dt className="shrink-0 text-slate-500 dark:text-slate-400">
            {t.organization.users.gender}:
          </dt>
          <dd
            className={cn(
              "truncate font-semibold",
              user.gender
                ? "text-slate-800 dark:text-slate-200"
                : "font-normal italic text-slate-400 dark:text-slate-500"
            )}
          >
            {user.gender && user.gender in t.organization.users.genderOptions
              ? t.organization.users.genderOptions[
                  user.gender as "MALE" | "FEMALE"
                ]
              : t.organization.users.notProvided}
          </dd>
        </div>

        <div className="flex items-center gap-2 min-w-0">
          <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
          <dt className="shrink-0 text-slate-500 dark:text-slate-400">
            {t.organization.users.dateOfBirth}:
          </dt>
          <dd
            className={cn(
              "tabular-nums truncate font-semibold",
              user.dateOfBirth
                ? "text-slate-800 dark:text-slate-200"
                : "font-normal italic text-slate-400 dark:text-slate-500"
            )}
          >
            {user.dateOfBirth
              ? formatDateVi(user.dateOfBirth)
              : t.organization.users.notProvided}
          </dd>
        </div>

        <div className="flex items-center gap-2 min-w-0">
          <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
          <dt className="shrink-0 text-slate-500 dark:text-slate-400">
            {t.organization.users.placeOfBirth}:
          </dt>
          <dd
            className={cn(
              "truncate font-semibold",
              user.placeOfBirth
                ? "text-slate-800 dark:text-slate-200"
                : "font-normal italic text-slate-400 dark:text-slate-500"
            )}
          >
            {user.placeOfBirth || t.organization.users.notProvided}
          </dd>
        </div>

        <div className="flex items-center gap-2 min-w-0">
          <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
          <dt className="shrink-0 text-slate-500 dark:text-slate-400">
            {t.organization.users.hometown}:
          </dt>
          <dd
            className={cn(
              "truncate font-semibold",
              user.hometown
                ? "text-slate-800 dark:text-slate-200"
                : "font-normal italic text-slate-400 dark:text-slate-500"
            )}
          >
            {user.hometown || t.organization.users.notProvided}
          </dd>
        </div>

        <div className="flex items-center gap-2 min-w-0">
          <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
          <dt className="shrink-0 text-slate-500 dark:text-slate-400">
            {t.organization.users.residenceAddress}:
          </dt>
          <dd
            className={cn(
              "truncate font-semibold",
              user.residenceAddress
                ? "text-slate-800 dark:text-slate-200"
                : "font-normal italic text-slate-400 dark:text-slate-500"
            )}
          >
            {user.residenceAddress || t.organization.users.notProvided}
          </dd>
        </div>
      </dl>

      <div className="flex items-center justify-end border-t border-slate-200/70 pt-3 dark:border-slate-800">
        <span className="inline-flex items-center gap-1 text-[13px] font-bold text-brand transition-colors group-hover:text-brand-hover dark:text-teal-400">
          <span>
            {isReadOnly
              ? t.organization.users.viewProfile
              : t.organization.users.editProfile}
          </span>
          <ChevronRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
        </span>
      </div>
    </button>
  );
}

function DepartmentRowCard({
  dept,
  isSystemAdminActor,
  allDepartments,
  lang,
  inputClass,
  onResult,
}: {
  dept: OrganizationAdminData["departments"][number];
  isSystemAdminActor: boolean;
  allDepartments: OrganizationAdminData["departments"];
  lang: Locale;
  inputClass: string;
  onResult: (res: { success: boolean; message?: string; error?: string }) => void;
}) {
  const t = getMessages(lang);
  const isBodProtected =
    dept.code === BOD_DEPARTMENT_CODE && !isSystemAdminActor;
  const [name, setName] = useState(dept.name);
  const [parentId, setParentId] = useState(dept.parentId ?? "");
  const [isPending, startTransition] = useTransition();

  const isDirty =
    !isBodProtected &&
    (name.trim() !== dept.name || parentId !== (dept.parentId ?? ""));

  function handleSave() {
    if (isBodProtected) return;
    startTransition(async () => {
      const res = await updateDepartmentAction({
        id: dept.id,
        name,
        parentId: parentId || null,
      });
      onResult(res);
    });
  }

  if (isBodProtected) {
    return (
      <div className="surface-card space-y-3 border-l-4 border-l-amber-500 bg-amber-50/30 p-5 dark:border-l-amber-500 dark:bg-amber-950/15">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900 dark:bg-amber-950/80 dark:text-amber-300">
            {dept.code}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-950/80 dark:text-amber-300">
            <Lock className="h-3 w-3" />
            {t.organization.roles.adminOnlyTag}
          </span>
        </div>
        <p className="text-base font-bold text-slate-950 dark:text-white">
          {translateDepartmentName(dept.code, dept.name, lang)}
        </p>
        <p className="tabular-nums border-t border-amber-200/70 pt-2.5 text-xs font-semibold text-amber-900/80 dark:border-amber-900/50 dark:text-amber-300/80">
          {dept._count.users} {t.organization.departments.memberCount}
        </p>
      </div>
    );
  }

  return (
    <div className="surface-card space-y-4 p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-700 dark:bg-brand-deep/50 dark:text-teal-300">
          {dept.code}
        </span>
        <span className="tabular-nums text-xs font-semibold text-slate-500 dark:text-slate-400">
          {dept._count.users} {t.organization.departments.memberCount}
        </span>
      </div>

      <div className="space-y-3">
        <input
          type="text"
          value={name}
          disabled={isPending}
          onChange={(e) => setName(e.target.value)}
          className={inputClass}
        />

        <CustomSelect
          value={parentId}
          disabled={isPending}
          ariaLabel={t.organization.departments.parent}
          onChange={setParentId}
          options={[
            { value: "", label: t.organization.departments.noParent },
            ...allDepartments
              .filter((d) => d.id !== dept.id)
              .map((d) => ({
                value: d.id,
                label: translateDepartmentName(d.code, d.name, lang),
                badge: d.code,
              })),
          ]}
        />
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          disabled={!isDirty || isPending}
          onClick={handleSave}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Save className="h-3.5 w-3.5" />
          )}
          <span>{t.organization.departments.saveButton}</span>
        </button>
      </div>
    </div>
  );
}

function RoleRowCard({
  role,
  isSystemAdminActor,
  lang,
  inputClass,
  onResult,
}: {
  role: OrganizationAdminData["roles"][number];
  isSystemAdminActor: boolean;
  lang: Locale;
  inputClass: string;
  onResult: (res: { success: boolean; message?: string; error?: string }) => void;
}) {
  const t = getMessages(lang);
  const isCoreRole = LOCKED_ROLE_CODES.has(role.code);
  const isAdminRole = role.code === ROLE_CODES.ADMIN;
  const isReadOnlyRole = isAdminRole || (isCoreRole && !isSystemAdminActor);
  const isSystemRole = SYSTEM_ROLE_CODES.has(role.code);
  const [name, setName] = useState(role.name);
  const [level, setLevel] = useState(String(role.level));
  const [description, setDescription] = useState(role.description ?? "");
  const [isPending, startTransition] = useTransition();

  const isDirty =
    !isReadOnlyRole &&
    (name.trim() !== role.name ||
      (!isSystemRole && Number(level) !== role.level) ||
      description.trim() !== (role.description ?? ""));

  function handleSave() {
    if (isReadOnlyRole) return;
    startTransition(async () => {
      const res = await updateRoleAction({
        id: role.id,
        name,
        level: isSystemRole ? role.level : Number(level),
        description: description || null,
      });
      onResult(res);
    });
  }

  if (isReadOnlyRole) {
    return (
      <div className="surface-card space-y-3 border-l-4 border-l-amber-500 bg-amber-50/30 p-5 dark:border-l-amber-500 dark:bg-amber-950/15">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900 dark:bg-amber-950/80 dark:text-amber-300">
              {role.code}
            </span>
            <span className="tabular-nums rounded-lg bg-white/80 px-2 py-0.5 text-xs font-bold text-amber-800 dark:bg-surface-darkCard dark:text-amber-300">
              Level {role.level}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-950/80 dark:text-amber-300">
            <Lock className="h-3 w-3" />
            {isAdminRole
              ? t.organization.roles.lockedTag
              : t.organization.roles.adminOnlyTag}
          </span>
        </div>

        <div>
          <p className="text-base font-bold text-slate-950 dark:text-white">
            {translateRoleName(role.code, role.name, lang)}
          </p>
          {role.description ? (
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {role.description}
            </p>
          ) : null}
        </div>

        <p className="tabular-nums border-t border-amber-200/70 pt-2.5 text-xs font-semibold text-amber-900/80 dark:border-amber-900/50 dark:text-amber-300/80">
          {role._count.users} {t.organization.roles.memberCount}
        </p>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "surface-card space-y-4 p-5",
        isCoreRole &&
          "border-l-4 border-l-amber-500 bg-amber-50/25 dark:border-l-amber-500 dark:bg-amber-950/15"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "rounded-lg px-2.5 py-1 text-xs font-bold",
              isCoreRole
                ? "bg-amber-100 text-amber-900 dark:bg-amber-950/80 dark:text-amber-300"
                : "bg-teal-50 text-teal-700 dark:bg-brand-deep/50 dark:text-teal-300"
            )}
          >
            {role.code}
          </span>
          <span className="tabular-nums rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            Level {role.level}
          </span>
          {isCoreRole ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-950/80 dark:text-amber-300">
              <Lock className="h-3 w-3" />
              {t.organization.roles.adminOnlyTag}
            </span>
          ) : isSystemRole ? (
            <span className="rounded-md bg-surface-canvas px-2 py-0.5 text-[11px] font-semibold text-slate-500 dark:bg-surface-darkMuted dark:text-slate-400">
              {t.organization.roles.systemTag}
            </span>
          ) : null}
        </div>
        <span className="tabular-nums text-xs font-semibold text-slate-500 dark:text-slate-400">
          {role._count.users} {t.organization.roles.memberCount}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_96px]">
        <input
          type="text"
          value={name}
          disabled={isPending}
          onChange={(e) => setName(e.target.value)}
          className={inputClass}
        />
        <input
          type="number"
          min={isSystemRole ? 0 : 1}
          max={99}
          value={level}
          disabled={isPending || isSystemRole}
          onChange={(e) => setLevel(e.target.value)}
          className={cn(inputClass, "tabular-nums")}
        />
      </div>

      <input
        type="text"
        value={description}
        disabled={isPending}
        onChange={(e) => setDescription(e.target.value)}
        placeholder={t.organization.roles.description}
        className={inputClass}
      />

      <div className="flex justify-end">
        <button
          type="button"
          disabled={!isDirty || isPending}
          onClick={handleSave}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Save className="h-3.5 w-3.5" />
          )}
          <span>{t.organization.roles.saveButton}</span>
        </button>
      </div>
    </div>
  );
}
