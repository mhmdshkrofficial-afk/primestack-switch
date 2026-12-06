// src/scripts/check-ledger-entries.ts
import { prisma } from "../core/database.js";

async function checkEntries() {
  const entries = await prisma.journalEntry.findMany({
    where: {
      reference: {
        contains: "PAYOUT",
      },
    },
    orderBy: { createdAt: "desc" },
    take: 10,
    include: {
      lines: {
        include: { account: true },
      },
    },
  });

  console.log("Recent PAYOUT entries:");
  for (const entry of entries) {
    console.log(`\n${entry.reference}`);
    console.log(`Type: ${entry.entryType}, Status: ${entry.status}`);
    for (const line of entry.lines) {
      console.log(`  ${line.account.code}: Debit=${line.debit}, Credit=${line.credit}`);
    }
  }

  await prisma.$disconnect();
  process.exit(0);
}

checkEntries();
