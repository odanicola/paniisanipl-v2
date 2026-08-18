import "dotenv/config";

import { PrismaClient } from "../generated/prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

const adapter = new PrismaMariaDb({
  host: process.env.DB_HOST ?? "db",
  port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER ?? "paniisan",
  password: process.env.DB_PASSWORD ?? "paniisan_dev_password",
  database: process.env.DB_NAME ?? "paniisan",
  connectionLimit: 5,
});

const prisma = new PrismaClient({
  adapter,
});

const paymentTypes = ["Iuran Sosial", "Iuran Sampah", "Iuran Keamanan"];

async function main() {
  console.log("Seeding payment types...");

  for (const name of paymentTypes) {
    await prisma.paymentType.upsert({
      where: {
        name,
      },
      update: {},
      create: {
        name,
      },
    });
  }

  console.log("Payment types seeded successfully.");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
