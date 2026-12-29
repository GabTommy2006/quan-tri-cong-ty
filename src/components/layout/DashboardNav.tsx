"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  GitBranch,
  Loader2,
  PlusCircle,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getMessages, type Locale } from "@/lib/i18n";

interface DashboardNavProps {
  isAdmin: boolean;
  canApprove: boolean;
  canMonitor: boolean;
  canManageOrg: boolean;
  pendingApprovalCount: number;
  pendingAdminChangeCount?: number;
  lang: Locale;
}

interface NavItem {
  href: string;
  label: string;
  icon: typeof Building2;
  isActive: boolean;
  badge?: number;
}

export function DashboardNav({
  isAdmin,
  canApprove,
  canMonitor,
  canManageOrg,
  pendingApprovalCount,
  pendingAdminChangeCount = 0,
  lang,
}: DashboardNavProps) {
  const pathname = usePathname();
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const t = getMessages(lang);

  useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  const adminItems: NavItem[] = canManageOrg
    ? [
        {
          href: "/admin/approvals",
          label: isAdmin ? t.nav.adminApprovals : t.nav.myAdminProposals,
          icon: ClipboardCheck,
          isActive: pathname.startsWith("/admin/approvals"),
          badge:
            isAdmin && pendingAdminChangeCount > 0
              ? pendingAdminChangeCount
              : undefined,
        },
        {
          href: "/admin/organization",
          label: t.nav.organization,
          icon: Users,
          isActive: pathname.startsWith("/admin/organization"),
        },
        {
          href: "/admin/workflows",
          label: t.nav.workflows,
          icon: GitBranch,
          isActive: pathname.startsWith("/admin/workflows"),
        },
      ]
    : [];

  const primaryItems: NavItem[] = isAdmin
    ? [
        ...adminItems,
        {
          href: "/monitor",
          label: t.nav.monitor,
          icon: Building2,
          isActive: pathname.startsWith("/monitor"),
        },
      ]
    : [
        ...(canApprove
          ? [
              {
                href: "/approvals",
                label: t.nav.approvals,
                icon: CheckCircle2,
                isActive: pathname.startsWith("/approvals"),
                badge:
                  pendingApprovalCount > 0 ? pendingApprovalCount : undefined,
              },
            ]
          : []),
        ...(canMonitor
          ? [
              {
                href: "/monitor",
                label: t.nav.monitor,
                icon: Building2,
                isActive: pathname.startsWith("/monitor"),
              },
            ]
          : []),
        {
          href: "/requests",
          label: t.nav.myRequests,
          icon: FileText,
          isActive:
            pathname === "/requests" ||
            (pathname.startsWith("/requests/") && pathname !== "/requests/new"),
        },
        {
          href: "/requests/new",
          label: t.nav.newRequest,
          icon: PlusCircle,
          isActive: pathname === "/requests/new",
        },
      ];

  function renderLink(item: NavItem) {
    const Icon = item.icon;
    const isNavigatingToThis = pendingHref === item.href;
    const isVisuallyActive = pendingHref ? isNavigatingToThis : item.isActive;

    return (
      <Link
        key={item.href}
        href={item.href}
        prefetch
        onClick={() => {
          if (!item.isActive) {
            setPendingHref(item.href);
          }
        }}
        className={cn(
          "group flex items-center justify-between rounded-xl px-3 py-2 text-sm font-semibold transition-all duration-150 active:scale-[0.98]",
          isVisuallyActive
            ? "bg-surface-ink text-white shadow-sm shadow-slate-900/15 hover:bg-brand dark:bg-brand dark:hover:bg-brand-hover"
            : "text-slate-700 hover:bg-brand-tint hover:text-brand dark:text-slate-300 dark:hover:bg-brand-deep/50 dark:hover:text-white"
        )}
      >
        <span className="flex min-w-0 items-center gap-3">
          {isNavigatingToThis ? (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-white" />
          ) : (
            <Icon
              className={cn(
                "h-4 w-4 shrink-0 transition-colors",
                isVisuallyActive
                  ? "text-white"
                  : "text-slate-500 group-hover:text-brand dark:text-slate-400 dark:group-hover:text-white"
              )}
            />
          )}
          <span className="truncate">{item.label}</span>
        </span>

        {item.badge !== undefined ? (
          <span
            className={cn(
              "tabular-nums inline-flex min-w-6 items-center justify-center rounded-full px-2 py-0.5 text-xs font-bold",
              isVisuallyActive
                ? "bg-white/20 text-white"
                : "bg-brand text-white"
            )}
          >
            {item.badge}
          </span>
        ) : null}
      </Link>
    );
  }

  return (
    <>
      {pendingHref ? (
        <div
          aria-hidden="true"
          className="fixed inset-x-0 top-0 z-50 h-1 overflow-hidden bg-transparent"
        >
          <div className="animate-route-progress h-full w-full bg-gradient-to-r from-brand via-brand-hover to-brand-accent" />
        </div>
      ) : null}

      <nav className="flex flex-row gap-1.5 lg:flex-col lg:gap-1" aria-label="Menu">
        {primaryItems.map(renderLink)}

        {!isAdmin && adminItems.length > 0 ? (
          <div className="flex flex-row gap-1.5 lg:mt-2 lg:flex-col lg:gap-1 lg:border-t lg:border-slate-200/80 lg:pt-2.5 dark:lg:border-slate-800">
            <span className="hidden px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 lg:block">
              {t.nav.adminSection}
            </span>
            {adminItems.map(renderLink)}
          </div>
        ) : null}
      </nav>
    </>
  );
}
