// src/scripts/check-inbound-payments.ts
import { prisma } from "../core/database.js";

async function checkInboundPayments() {
  const payments = await prisma.inboundPayment.findMany({
    where: {
      OR: [
        { endToEndId: { contains: "E2E-PS-50000" } },
        { endToEndId: { contains: "MX3N4" } },
      ],
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      endToEndId: true,
      status: true,
      amount: true,
      currency: true,
      sender: true,
      sourceFormat: true,
      journalEntryRef: true,
      creditedAt: true,
      createdAt: true,
    },
  });

  console.log("Inbound Payments matching criteria:");
  for (const payment of payments) {
    console.log(`${payment.endToEndId}: ${payment.status} - $${payment.amount} ${payment.currency}`);
    console.log(`  Journal: ${payment.journalEntryRef || "none"}`);
    console.log(`  Credited: ${payment.creditedAt?.toISOString() || "not yet"}`);
    console.log(`  Source: ${payment.sourceFormat}`);
  }

  await prisma.$disconnect();
  process.exit(0);
}

checkInboundPayments();
