import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import { getUserPreferences } from "@/lib/preferences";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "WorkFlow — Cổng Quản trị & Phê duyệt Nội bộ",
  description: "Hệ thống xử lý quy trình phê duyệt công việc nhiều cấp trong doanh nghiệp",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { theme, lang } = await getUserPreferences();

  return (
    <html lang={lang} className={theme === "dark" ? "dark" : undefined}>
      <body className={beVietnamPro.className}>{children}</body>
    </html>
  );
}
