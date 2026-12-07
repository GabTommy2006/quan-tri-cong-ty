import { ArrowRight, CheckCircle2, GitBranch, Users } from "lucide-react";

const FIXED_WORKFLOW_STEPS = [
  { order: 1, code: "TN", title: "Trưởng nhóm", scope: "Cùng phòng ban" },
  { order: 2, code: "TP", title: "Trưởng phòng", scope: "Cùng phòng ban" },
  { order: 3, code: "PGD", title: "Phó Giám đốc", scope: "Toàn công ty" },
  { order: 4, code: "GD", title: "Giám đốc", scope: "Toàn công ty" },
];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-50 px-6 py-12 text-slate-900">
      <div className="mx-auto max-w-4xl space-y-10">
        <header className="space-y-3 border-b border-slate-200 pb-8">
          <h1 className="text-3xl font-bold tracking-tight text-slate-950">
            Hệ thống Phê duyệt Công việc Nội bộ
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-slate-600">
            Nền tảng xử lý quy trình xét duyệt nhiều cấp dành cho doanh nghiệp. Đã khởi tạo kiến
            trúc Feature-based và cấu trúc dữ liệu cho quy trình phê duyệt đơn xin nghỉ phép.
          </p>
        </header>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2.5">
            <GitBranch className="h-5 w-5 text-blue-600" />
            <h2 className="text-lg font-semibold text-slate-900">
              Luồng phê duyệt tiêu chuẩn (4 cấp cố định - Phase 1)
            </h2>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-4">
            {FIXED_WORKFLOW_STEPS.map((step, index) => (
              <div
                key={step.code}
                className="relative flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="tabular-nums inline-flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-xs font-semibold text-white">
                    {step.order}
                  </span>
                  {index < FIXED_WORKFLOW_STEPS.length - 1 ? (
                    <ArrowRight className="hidden h-4 w-4 text-slate-400 sm:block" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  )}
                </div>
                <div className="mt-4">
                  <p className="font-semibold text-slate-900">{step.title}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{step.scope}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2.5">
            <Users className="h-5 w-5 text-blue-600" />
            <h2 className="text-lg font-semibold text-slate-900">
              Cấu trúc Module (Feature-Based Architecture)
            </h2>
          </div>
          <ul className="mt-4 divide-y divide-slate-100 text-sm text-slate-700">
            <li className="flex items-center justify-between py-2.5">
              <span className="font-medium text-slate-900">src/features/organization</span>
              <span className="text-slate-600">Quản lý Phòng ban, Chức vụ & Nhân sự</span>
            </li>
            <li className="flex items-center justify-between py-2.5">
              <span className="font-medium text-slate-900">src/features/workflow</span>
              <span className="text-slate-600">Workflow Engine, phân giải người duyệt & tiến trình</span>
            </li>
            <li className="flex items-center justify-between py-2.5">
              <span className="font-medium text-slate-900">src/features/leave-requests</span>
              <span className="text-slate-600">Nghiệp vụ Đơn xin nghỉ phép & Hộp thư xét duyệt</span>
            </li>
          </ul>
        </section>
      </div>
    </main>
  );
}
