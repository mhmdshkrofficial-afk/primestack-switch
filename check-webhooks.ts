import { prisma } from "./src/core/database.js";

async function check() {
  await prisma.$connect();
  const webhooks = await prisma.inboundPayment.findMany({
    where: { currency: "USD" },
    orderBy: { createdAt: "desc" },
    take: 10
  });
  
  console.log("Recent Webhooks:");
  for (const w of webhooks) {
    console.log("ID:", w.id);
    console.log("Status:", w.status);
    console.log("Amount:", w.amount, w.currency);
    console.log("Source:", w.source);
    console.log("Journal:", w.journalEntryRef);
    console.log("");
  }
  
  process.exit(0);
}

check();
