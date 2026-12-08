"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CheckCircle2, FileText, PlusCircle } from "lucide-react";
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
    <nav className="flex flex-row gap-1.5 lg:flex-col lg:gap-2" aria-label="Menu">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "group flex items-center justify-between rounded-xl px-4 py-3 text-[15px] font-semibold transition-all duration-150",
              item.isActive
                ? "bg-slate-900 text-white shadow-md shadow-slate-900/15"
                : "text-slate-700 hover:bg-white/85 hover:text-slate-950"
            )}
          >
            <span className="flex items-center gap-3.5">
              <Icon
                className={cn(
                  "h-5 w-5 shrink-0 transition-colors",
                  item.isActive
                    ? "text-white"
                    : "text-slate-500 group-hover:text-slate-800"
                )}
              />
              <span>{item.label}</span>
            </span>

            {item.badge !== undefined ? (
              <span
                className={cn(
                  "tabular-nums inline-flex min-w-6 items-center justify-center rounded-full px-2 py-0.5 text-xs font-bold",
                  item.isActive
                    ? "bg-white/20 text-white"
                    : "bg-indigo-600 text-white"
                )}
              >
                {item.badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
