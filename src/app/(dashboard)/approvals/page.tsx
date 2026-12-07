import { Inbox } from "lucide-react";

export default function ApprovalsPlaceholderPage() {
  return (
    <div className="space-y-7">
      <h1 className="text-3xl font-bold tracking-tight text-slate-950">
        Cần phê duyệt
      </h1>

      <div className="surface-card flex flex-col items-center justify-center px-8 py-20 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
          <Inbox className="h-7 w-7" />
        </div>
        <p className="mt-5 text-lg font-bold text-slate-900">
          Hộp thư phê duyệt sẽ mở ở Issue #4
        </p>
      </div>
    </div>
  );
}
