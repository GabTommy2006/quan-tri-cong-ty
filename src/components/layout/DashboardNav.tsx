"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CheckCircle2, FileText, Loader2, PlusCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface DashboardNavProps {
  canApprove: boolean;
  pendingApprovalCount: number;
}

export function DashboardNav({
  canApprove,
  pendingApprovalCount,
}: DashboardNavProps) {
  const pathname = usePathname();
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  const items = [
    ...(canApprove
      ? [
          {
            href: "/approvals",
            label: "Cần phê duyệt",
            icon: CheckCircle2,
            isActive: pathname.startsWith("/approvals"),
            badge: pendingApprovalCount > 0 ? pendingApprovalCount : undefined,
          },
        ]
      : []),
    {
      href: "/requests",
      label: "Đơn của tôi",
      icon: FileText,
      isActive:
        pathname === "/requests" ||
        (pathname.startsWith("/requests/") && pathname !== "/requests/new"),
    },
    {
      href: "/requests/new",
      label: "Tạo đơn mới",
      icon: PlusCircle,
      isActive: pathname === "/requests/new",
    },
  ];

  return (
    <>
      {pendingHref ? (
        <div
          aria-hidden="true"
          className="fixed inset-x-0 top-0 z-50 h-1 overflow-hidden bg-transparent"
        >
          <div className="animate-route-progress h-full w-full bg-gradient-to-r from-[#1D4ED8] via-[#0EA5E9] to-[#06B6D4]" />
        </div>
      ) : null}

      <nav className="flex flex-row gap-1.5 lg:flex-col lg:gap-2" aria-label="Menu">
        {items.map((item) => {
          const Icon = item.icon;
          const isNavigatingToThis = pendingHref === item.href;
          const isVisuallyActive = pendingHref
            ? isNavigatingToThis
            : item.isActive;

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
                "group flex items-center justify-between rounded-xl px-4 py-3 text-[15px] font-semibold transition-all duration-150 active:scale-[0.98]",
                isVisuallyActive
                  ? "bg-[#0F172A] text-white shadow-md shadow-slate-900/15 hover:bg-[#1D4ED8]"
                  : "text-slate-700 hover:bg-[#DBEAFE] hover:text-[#1D4ED8]"
              )}
            >
              <span className="flex items-center gap-3.5">
                {isNavigatingToThis ? (
                  <Loader2 className="h-5 w-5 shrink-0 animate-spin text-white" />
                ) : (
                  <Icon
                    className={cn(
                      "h-5 w-5 shrink-0 transition-colors",
                      isVisuallyActive
                        ? "text-white"
                        : "text-slate-500 group-hover:text-[#1D4ED8]"
                    )}
                  />
                )}
                <span>{item.label}</span>
              </span>

              {item.badge !== undefined ? (
                <span
                  className={cn(
                    "tabular-nums inline-flex min-w-6 items-center justify-center rounded-full px-2 py-0.5 text-xs font-bold",
                    isVisuallyActive
                      ? "bg-white/20 text-white"
                      : "bg-[#1D4ED8] text-white"
                  )}
                >
                  {item.badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
