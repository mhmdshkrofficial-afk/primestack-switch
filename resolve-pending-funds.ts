import { prisma } from "./src/core/database.js";

async function main() {
  console.log("=== RESOLVE PENDING FUNDS ===\n");

  // Find pending InboundPayment records
  const pending = await prisma.inboundPayment.findMany({
    where: {
      status: "PENDING",
      currency: "USD",
    },
    orderBy: { createdAt: "asc" },
    take: 10,
  });

  console.log(`Found ${pending.length} pending InboundPayment records:\n`);

  for (const p of pending) {
    console.log("ID:", p.id);
    console.log("End-to-End ID:", p.endToEndId);
    console.log("Amount:", p.amount, p.currency);
    console.log("Status:", p.status);
    console.log("Source:", p.source);
    console.log("Source Format:", p.sourceFormat);
    console.log("Created:", p.createdAt);
    console.log("Credited:", p.creditedAt || "NOT CREDITED");
    console.log("");
  }

  // Check ledger entries for these pending payments
  if (pending.length > 0) {
    console.log("Checking for corresponding ledger entries...\n");

    for (const p of pending) {
      const journalRef = p.journalEntryRef;
      if (journalRef) {
        const entry = await prisma.journalEntry.findUnique({
          where: { reference: journalRef },
        });

        if (entry) {
          console.log(`Pending ${p.amount} ${p.currency} has journal entry: ${journalRef}`);
          console.log(`  Entry Type: ${entry.entryType}`);
          console.log(`  Source: ${entry.source}`);
          console.log(`  Status: ${entry.status}`);
        } else {
          console.log(`Pending ${p.amount} ${p.currency} has no journal entry: ${journalRef}`);
        }
        console.log("");
      }
    }
  }

  console.log("\n=== NEXT STEPS ===");
  console.log("1. For pacs.008 (XML) uploads: Funds should auto-credit to SYSTEM-FUNDING-USD");
  console.log("2. If pending, the InboundPayment needs to be confirmed");
  console.log("3. Then funds can be moved from SYSTEM-FUNDING-USD to PLATFORM:RESERVE");
  console.log("4. Finally, payout from PLATFORM:RESERVE to Wise");

  process.exit(0);
}

main();
