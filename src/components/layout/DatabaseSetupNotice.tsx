import { AlertTriangle, Database, Terminal } from "lucide-react";

interface DatabaseSetupNoticeProps {
  reason: "CONNECTION_FAILED" | "EMPTY_SEED";
  detail?: string;
}

export function DatabaseSetupNotice({ reason, detail }: DatabaseSetupNoticeProps) {
  return (
    <main className="min-h-screen bg-slate-50 px-6 py-16 text-slate-900">
      <div className="mx-auto max-w-2xl rounded-xl border border-amber-200 bg-white p-8">
        <div className="flex items-start gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-semibold text-slate-950">
              {reason === "CONNECTION_FAILED"
                ? "Chưa kết nối được cơ sở dữ liệu PostgreSQL"
                : "Cơ sở dữ liệu chưa được nạp dữ liệu nhân sự mẫu"}
            </h1>
            <p className="text-sm leading-relaxed text-slate-600">
              {reason === "CONNECTION_FAILED"
                ? "Ứng dụng đã sẵn sàng, nhưng thông tin xác thực PostgreSQL trong file .env chưa khớp với máy local của bạn (hoặc chưa chạy migrate)."
                : "Kết nối PostgreSQL đã thành công, nhưng bảng nhân sự và quy trình 4 bước đang trống."}
            </p>
          </div>
        </div>

        {detail ? (
          <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-xs text-slate-700">
            {detail}
          </div>
        ) : null}

        <div className="mt-6 space-y-4 border-t border-slate-200 pt-6 text-sm">
          <div className="flex items-center gap-2 font-medium text-slate-900">
            <Database className="h-4 w-4 text-teal-600" />
            <span>1. Kiểm tra chuỗi kết nối trong file .env</span>
          </div>
          <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3.5 font-mono text-xs text-slate-100">
            {`DATABASE_URL="postgresql://postgres:<MAT_KHAU>@localhost:5432/quan_tri_cong_ty?schema=public"\nDIRECT_URL="postgresql://postgres:<MAT_KHAU>@localhost:5432/quan_tri_cong_ty?schema=public"`}
          </pre>

          <div className="flex items-center gap-2 pt-2 font-medium text-slate-900">
            <Terminal className="h-4 w-4 text-teal-600" />
            <span>2. Tạo bảng và nạp 5 vai trò nhân sự mẫu</span>
          </div>
          <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3.5 font-mono text-xs text-slate-100">
            {`pnpm db:migrate\npnpm db:seed`}
          </pre>
          <p className="text-xs text-slate-500">
            Sau khi chạy xong 2 lệnh trên, hãy tải lại (F5) trang này để bắt đầu nộp và duyệt đơn.
          </p>
        </div>
      </div>
    </main>
  );
}
