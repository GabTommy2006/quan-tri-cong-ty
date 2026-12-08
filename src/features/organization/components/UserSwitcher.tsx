"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronsUpDown, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { switchDemoUserAction } from "../actions";
import type { UserWithOrgContext } from "../types";

interface UserSwitcherProps {
  currentUser: UserWithOrgContext;
  users: UserWithOrgContext[];
  compact?: boolean;
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function UserSwitcher({
  currentUser,
  users,
  compact = false,
}: UserSwitcherProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  // Nhóm nhân sự theo phòng ban để dễ chọn khi demo
  const groupedUsers = useMemo(() => {
    const groups = new Map<string, UserWithOrgContext[]>();
    for (const user of users) {
      const deptName = user.department.name;
      const list = groups.get(deptName) ?? [];
      list.push(user);
      groups.set(deptName, list);
    }
    return Array.from(groups.entries());
  }, [users]);

  useEffect(() => {
    if (!isOpen) return;
    function handleOutsideClick(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  function handleSelectUser(userId: string) {
    if (userId === currentUser.id) {
      setIsOpen(false);
      return;
    }

    setIsOpen(false);
    startTransition(async () => {
      const result = await switchDemoUserAction(userId);
      if (result.success) {
        router.refresh();
      }
    });
  }

  return (
    <div ref={containerRef} className="relative">
      {/* Nút mở menu chuyển vai trò */}
      {compact ? (
        <button
          type="button"
          disabled={isPending}
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white/90 px-3 py-2 text-left text-xs shadow-sm transition-colors hover:bg-white disabled:opacity-60"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-[11px] font-bold text-white">
            {isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              currentUser.role.code
            )}
          </span>
          <span className="hidden font-semibold text-slate-900 sm:inline">
            {currentUser.name}
          </span>
          <ChevronsUpDown className="h-3.5 w-3.5 text-slate-400" />
        </button>
      ) : (
        <button
          type="button"
          disabled={isPending}
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className="w-full rounded-2xl border border-slate-200/80 bg-white/90 p-4 text-left shadow-sm transition-all hover:border-indigo-300 hover:bg-white disabled:opacity-70"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white">
              {isPending ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                getInitials(currentUser.name)
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-bold text-slate-950">
                {currentUser.name}
              </p>
              <p className="tabular-nums mt-0.5 truncate text-xs font-medium text-slate-500">
                {currentUser.employeeCode} · {currentUser.department.name}
              </p>
            </div>
            <ChevronsUpDown className="h-4 w-4 shrink-0 text-slate-400" />
          </div>
          <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-100/90 px-3 py-1.5 text-xs">
            <span className="text-slate-500">Đổi vai trò</span>
            <span className="font-bold text-indigo-700">
              {currentUser.role.name}
            </span>
          </div>
        </button>
      )}

      {/* Danh sách chọn nhanh nhân sự */}
      {isOpen ? (
        <div
          role="listbox"
          aria-label="Chọn nhân sự thao tác"
          className={cn(
            "z-50 max-h-[70vh] overflow-y-auto rounded-2xl border border-slate-200/90 bg-white p-2 shadow-2xl shadow-slate-900/15",
            compact
              ? "absolute right-0 top-full mt-2 w-72"
              : "absolute bottom-full left-0 mb-2.5 w-full min-w-[260px]"
          )}
        >
          <div className="space-y-3 p-1">
            {groupedUsers.map(([deptName, deptUsers]) => (
              <div key={deptName} className="space-y-1">
                <p className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {deptName}
                </p>
                {deptUsers.map((user) => {
                  const isCurrent = user.id === currentUser.id;
                  return (
                    <button
                      key={user.id}
                      type="button"
                      role="option"
                      aria-selected={isCurrent}
                      onClick={() => handleSelectUser(user.id)}
                      className={cn(
                        "flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors",
                        isCurrent
                          ? "bg-indigo-50 text-indigo-950"
                          : "text-slate-700 hover:bg-slate-100"
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">
                          {user.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {user.role.name}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span
                          className={cn(
                            "rounded-md px-1.5 py-0.5 text-[11px] font-bold",
                            isCurrent
                              ? "bg-indigo-600 text-white"
                              : "bg-slate-100 text-slate-600"
                          )}
                        >
                          {user.role.code}
                        </span>
                        {isCurrent ? (
                          <Check className="h-4 w-4 shrink-0 text-indigo-600" />
                        ) : null}
                      </div>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
