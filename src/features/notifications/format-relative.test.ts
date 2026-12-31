import { describe, expect, it } from "vitest";
import { formatRelativeTime, formatUnreadBadge } from "./format-relative";

describe("formatRelativeTime", () => {
  const now = new Date("2026-12-31T10:00:00.000Z").getTime();

  it("hiển thị Vừa xong / Just now khi dưới 60 giây", () => {
    const t = new Date(now - 25 * 1000);
    expect(formatRelativeTime(t, "vi", now)).toBe("Vừa xong");
    expect(formatRelativeTime(t, "en", now)).toBe("Just now");
  });

  it("hiển thị đúng số phút, số giờ và số ngày trước", () => {
    expect(formatRelativeTime(new Date(now - 5 * 60 * 1000), "vi", now)).toBe(
      "5 phút trước"
    );
    expect(
      formatRelativeTime(new Date(now - 3 * 3600 * 1000), "en", now)
    ).toBe("3h ago");
    expect(
      formatRelativeTime(new Date(now - 4 * 86400 * 1000), "vi", now)
    ).toBe("4 ngày trước");
  });

  it("hiển thị ngày dd/MM/yyyy khi quá 30 ngày", () => {
    const oldDate = new Date("2026-01-15T08:00:00.000Z");
    expect(formatRelativeTime(oldDate, "vi", now)).toBe("15/01/2026");
  });
});

describe("formatUnreadBadge", () => {
  it("trả về null khi 0 hoặc âm, và 9+ khi lớn hơn 9", () => {
    expect(formatUnreadBadge(0)).toBeNull();
    expect(formatUnreadBadge(-2)).toBeNull();
    expect(formatUnreadBadge(4)).toBe("4");
    expect(formatUnreadBadge(9)).toBe("9");
    expect(formatUnreadBadge(15)).toBe("9+");
  });
});
