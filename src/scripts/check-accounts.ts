// src/scripts/check-accounts.ts
import { prisma } from "../core/database.js";

async function checkAccounts() {
  const accounts = await prisma.account.findMany({
    where: {
      OR: [
        { code: { contains: "FUNDING" } },
        { code: { contains: "RESERVE" } },
      ],
    },
    orderBy: { code: "asc" },
    select: {
      id: true,
      code: true,
      name: true,
      type: true,
      balance: true,
      currency: true,
    },
  });

  console.log("Accounts matching criteria:");
  for (const account of accounts) {
    console.log(`${account.code} (${account.type}): balance=${account.balance}, currency=${account.currency}`);
  }

  await prisma.$disconnect();
  process.exit(0);
}

checkAccounts();
