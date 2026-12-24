import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  prismaUrl: string | undefined;
};

/**
 * Bổ sung connect_timeout & pool_timeout (30s) cho Neon Serverless khi database
 * vừa tỉnh dậy sau trạng thái nghỉ (cold-start) để tránh lỗi timeout 10s mặc định.
 */
function buildConnectionUrl(rawUrl: string | undefined): string | undefined {
  if (!rawUrl) return undefined;
  try {
    const parsed = new URL(rawUrl);
    if (!parsed.searchParams.has("connect_timeout")) {
      parsed.searchParams.set("connect_timeout", "30");
    }
    if (!parsed.searchParams.has("pool_timeout")) {
      parsed.searchParams.set("pool_timeout", "30");
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

const currentUrl = buildConnectionUrl(process.env.DATABASE_URL);

function createPrismaClient() {
  if (globalForPrisma.prisma && globalForPrisma.prismaUrl !== currentUrl) {
    globalForPrisma.prisma.$disconnect().catch(() => {});
  }

  const client = new PrismaClient({
    datasources: currentUrl ? { db: { url: currentUrl } } : undefined,
    log: [
      { emit: "event", level: "error" },
      ...(process.env.NODE_ENV === "development"
        ? [{ emit: "event" as const, level: "warn" as const }]
        : []),
    ],
  });

  client.$on("error", (event) => {
    // Bỏ qua thông báo đóng kết nối nhàn rỗi (idle timeout) đặc trưng của Neon Free
    if (event.message.includes("kind: Closed")) {
      return;
    }
    console.error("prisma:error", event.message);
  });

  if (process.env.NODE_ENV === "development") {
    client.$on("warn", (event) => {
      console.warn("prisma:warn", event.message);
    });
  }

  return client;
}

export const db =
  globalForPrisma.prisma && globalForPrisma.prismaUrl === currentUrl
    ? globalForPrisma.prisma
    : createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
  globalForPrisma.prismaUrl = currentUrl;
}
