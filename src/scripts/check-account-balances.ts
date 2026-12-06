// src/scripts/check-account-balances.ts
import { prisma } from "../core/database.js";

async function checkBalances() {
  const accounts = await prisma.account.findMany({
    where: {
      OR: [
        { code: "PLATFORM:RESERVE:USD" },
        { code: "SYSTEM-FUNDING-USD" },
      ],
    },
    select: {
      code: true,
      balance: true,
      heldBalance: true,
      type: true,
      currency: true,
    },
  });

  console.log("Account Balances:");
  for (const account of accounts) {
    const available = parseFloat(account.balance) - parseFloat(account.heldBalance || "0");
    console.log(`${account.code}:`);
    console.log(`  Balance: $${account.balance}`);
    console.log(`  Held: $${account.heldBalance || 0}`);
    console.log(`  Available: $${available.toFixed(2)}`);
    console.log(`  Type: ${account.type}`);
    console.log(`  Currency: ${account.currency}`);
  }

  await prisma.$disconnect();
  process.exit(0);
}

checkBalances();
