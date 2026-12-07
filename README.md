# Hệ thống Quản trị & Phê duyệt Công việc Nội bộ

Hệ thống xử lý quy trình phê duyệt nhiều cấp trong doanh nghiệp (Workflow Engine), xây dựng trên **Next.js (App Router)**, **PostgreSQL (`localhost` / `Neon`)** và **Prisma ORM**.

## Kiến trúc thư mục (Feature-Based Architecture)

```text
prisma/
├── schema.prisma        # Mô hình dữ liệu: Nhân sự, Định nghĩa Quy trình & Snapshot bước duyệt
└── seed.ts              # Dữ liệu mẫu: 5 vai trò, 3 phòng ban, 8 nhân sự & luồng duyệt 4 cấp cố định
src/
├── app/                 # Thin Router (Next.js App Router)
├── features/
│   ├── organization/    # Phòng ban, Chức vụ & Nhân sự
│   ├── workflow/        # Workflow Engine & Phân giải người phê duyệt
│   └── leave-requests/  # Nghiệp vụ Đơn xin nghỉ phép
├── components/ui/       # UI Components dùng chung
└── lib/                 # Hạ tầng dùng chung (Prisma Client, helpers)
```

## Hướng dẫn chạy Localhost

1. Cấu hình biến môi trường trong `.env` (copy từ `.env.example`):
   ```env
   DATABASE_URL="postgresql://postgres:<mat_khau>@localhost:5432/quan_tri_cong_ty?schema=public"
   DIRECT_URL="postgresql://postgres:<mat_khau>@localhost:5432/quan_tri_cong_ty?schema=public"
   ```
2. Khởi tạo bảng và dữ liệu mẫu:
   ```bash
   pnpm db:migrate
   pnpm db:seed
   ```
3. Mở giao diện kiểm tra Database trực quan:
   ```bash
   pnpm db:studio
   ```
4. Chạy server phát triển:
   ```bash
   pnpm dev
   ```
