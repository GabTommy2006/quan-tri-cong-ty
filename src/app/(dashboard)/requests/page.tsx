import Link from "next/link";
import { Plus } from "lucide-react";
import { requireCurrentUser } from "@/lib/session";
import { getMyLeaveRequests } from "@/features/leave-requests/server/queries";
import { MyRequestsTable } from "@/features/leave-requests/components/MyRequestsTable";

export default async function MyRequestsPage() {
  const currentUser = await requireCurrentUser();
  const requests = await getMyLeaveRequests(currentUser.id);

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight text-slate-950">
          Đơn nghỉ phép
        </h1>

        <Link
          href="/requests/new"
          className="inline-flex items-center gap-2.5 rounded-xl bg-[#0F172A] px-5 py-3 text-[15px] font-semibold text-white shadow-md shadow-slate-900/15 transition-all duration-150 hover:bg-[#1D4ED8] hover:shadow-lg"
        >
          <Plus className="h-5 w-5" />
          <span>Tạo đơn mới</span>
        </Link>
      </div>

      <MyRequestsTable requests={requests} />
    </div>
  );
}
