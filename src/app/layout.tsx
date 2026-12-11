import type { Metadata } from "next";
import localFont from "next/font/local";
import { getUserPreferences } from "@/lib/preferences";
import "./globals.css";

const beVietnamPro = localFont({
  src: [
    { path: "./fonts/BeVietnamPro-Regular.ttf", weight: "400" },
    { path: "./fonts/BeVietnamPro-Medium.ttf", weight: "500" },
    { path: "./fonts/BeVietnamPro-SemiBold.ttf", weight: "600" },
    { path: "./fonts/BeVietnamPro-Bold.ttf", weight: "700" },
  ],
  display: "swap",
  preload: false,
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
      {/* Browser extensions can add attributes to the body before hydration. */}
      <body className={beVietnamPro.className} suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
