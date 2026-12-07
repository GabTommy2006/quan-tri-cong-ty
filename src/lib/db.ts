import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  prismaUrl: string | undefined;
};

const currentUrl = process.env.DATABASE_URL;

export const db =
  globalForPrisma.prisma && globalForPrisma.prismaUrl === currentUrl
    ? globalForPrisma.prisma
    : new PrismaClient({
        datasources: currentUrl ? { db: { url: currentUrl } } : undefined,
        log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
      });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
  globalForPrisma.prismaUrl = currentUrl;
}
