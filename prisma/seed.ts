import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { seedDemoData } from "../lib/seed";

const prisma = new PrismaClient();

seedDemoData(prisma)
  .then((summary) => {
    console.log("Demo data seeded:", summary);
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
