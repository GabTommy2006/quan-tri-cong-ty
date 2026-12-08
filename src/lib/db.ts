import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  prismaUrl: string | undefined;
};

const currentUrl = process.env.DATABASE_URL;

function createPrismaClient() {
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
