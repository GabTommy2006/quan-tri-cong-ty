/**
 * BẢNG MÀU THƯƠNG HIỆU TẬP TRUNG (SINGLE SOURCE OF TRUTH)
 * -------------------------------------------------------------------------
 * Toàn bộ mã màu Hex của trang web được gom tại duy nhất file này và nạp
 * trực tiếp vào `tailwind.config.ts` + `src/app/globals.css`.
 *
 * Khi muốn đổi tông màu thương hiệu toàn trang (ví dụ từ Xanh cổ vịt sang
 * Xanh dương hoặc Tím), chỉ cần sửa mã Hex ở đây — toàn bộ nút bấm, thẻ,
 * viền, badge, lịch, Kanban và Dark Mode sẽ tự động cập nhật đồng bộ.
 */
export const BRAND_THEME = {
  /** Màu nhận diện thương hiệu chính (Deep Teal) */
  brand: {
    DEFAULT: "#0F766E", // Màu chính: nút active, link, tiêu điểm, điểm nhấn
    hover: "#0D9488", // Màu khi di chuột vào nút chính / dark mode button
    accent: "#14B8A6", // Màu nhấn sáng hơn (Dark mode primary, thanh tiến trình)
    light: "#5EEAD4", // Màu chữ nhấn sáng trên nền tối
    muted: "#99F6E4", // Viền nhấn nhạt
    soft: "#F0FDFA", // Nền nhấn siêu nhạt (Light mode)
    tint: "#CCFBF1", // Nền hover / chip nhẹ (Light mode)
    deep: "#134E4A", // Nền nhấn trầm (Dark mode)
  },

  /** Hệ màu nền, thẻ & chữ trung tính (Warm Paper Light / Warm Charcoal Dark) */
  surface: {
    canvas: "#F6F5F1", // Nền trang chính Light mode (giấy ấm)
    card: "#FFFFFF", // Nền thẻ Light mode
    border: "#E6E4DD", // Viền thẻ Light mode
    borderHover: "#CFCBB8", // Viền khi hover Light mode
    ink: "#18181B", // Chữ chính & nút đậm Light mode
    mutedText: "#52525B", // Chữ phụ Light mode
    darkCanvas: "#111110", // Nền trang chính Dark mode (than ấm)
    darkSubtle: "#151514", // Nền cột Kanban / vùng phụ Dark mode
    darkCard: "#191918", // Nền thẻ Dark mode
    darkHover: "#21211F", // Nền hover thẻ Dark mode
    darkMuted: "#242422", // Nền chip phụ Dark mode
    darkBorder: "#2A2926", // Viền thẻ Dark mode
    darkBorderHover: "#3F3D38", // Viền hover Dark mode
    darkInk: "#F5F5F4", // Chữ chính Dark mode
    darkMutedText: "#A1A1AA", // Chữ phụ Dark mode
  },

  /** Màu hành động nguy hiểm / Từ chối / Đăng xuất */
  danger: {
    DEFAULT: "#E11D48",
    hover: "#BE123C",
    soft: "#FFE4E6",
  },

  /** Màu phê duyệt thành công */
  success: {
    DEFAULT: "#059669",
    hover: "#047857",
  },

  /** Màu cảnh báo / Duyệt vượt quyền / Role trọng yếu */
  warning: {
    DEFAULT: "#D97706",
    hover: "#B45309",
  },
} as const;

export type BrandTheme = typeof BRAND_THEME;
