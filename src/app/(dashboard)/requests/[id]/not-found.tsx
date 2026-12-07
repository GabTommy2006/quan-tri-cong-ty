import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function RequestNotFoundPage() {
  return (
    <div className="surface-card px-6 py-16 text-center">
      <p className="text-base font-medium text-slate-900">
        Không tìm thấy đơn nghỉ phép
      </p>
      <Link
        href="/requests"
        className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Quay lại</span>
      </Link>
    </div>
  );
}
