import { prisma } from "./src/core/database.js";

async function main() {
  await prisma.$connect();
  const entries = await prisma.journalEntry.findMany({
    where: {
      entryType: "TRANSFER",
      source: { in: ["SUPE", "INBOUND", "WISE_WEBHOOK"] },
    },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  console.log("Recent Ledger Entries (pacs.008/Inbound):\n");

  for (const e of entries) {
    const lines = await prisma.journalLine.findMany({
      where: { entryId: e.id },
      include: { account: true },
      orderBy: { createdAt: "asc" },
    });

    console.log("Entry:", e.reference);
    console.log("Date:", e.createdAt);
    console.log("Source:", e.source);
    console.log("Description:", e.description);
    console.log("Lines:");
    for (const l of lines) {
      console.log(`  ${l.account.code}: Debit=${l.debit}, Credit=${l.credit}`);
    }
    console.log("");
  }

  process.exit(0);
}

main();
