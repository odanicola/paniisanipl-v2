import "server-only";

import { PrismaClient } from "@/generated/prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient() {
  const adapter = new PrismaMariaDb({
    host: process.env.DB_HOST ?? "db",
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? "paniisan",
    password: process.env.DB_PASSWORD ?? "paniisan_dev_password",
    database: process.env.DB_NAME ?? "paniisan",
    connectionLimit: 5,
  });

  return new PrismaClient({
    adapter,
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
