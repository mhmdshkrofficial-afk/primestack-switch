import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  // All SUPE journal entries
  const entries = await prisma.journalEntry.findMany({
    where: { source: { in: ["SUPE", "WISE_WEBHOOK"] } },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      reference: true,
      status: true,
      description: true,
      createdAt: true,
      lines: {
        select: {
          credit: true,
          debit: true,
          account: { select: { code: true, type: true } },
        },
      },
    },
  });

  console.log("\n=== SUPE LEDGER CREDITS ===");
  console.log("Total entries: " + entries.length);

  let totalCredited = 0;
  for (const e of entries) {
    const creditLine = e.lines.find((l) => Number(l.credit) > 0);
    if (creditLine) {
      const amt = Number(creditLine.credit);
      totalCredited += amt;
      console.log(
        `  ref=${e.reference.slice(0, 30)}  status=${e.status}  amount=${creditLine.credit}  dest=${creditLine.account.code}  date=${e.createdAt.toISOString().slice(0, 10)}`,
      );
    }
  }
  console.log(`\nTOTAL CREDITED: ${totalCredited.toFixed(4)}`);

  // InboundPayment tracking records
  const inbound = await prisma.inboundPayment.findMany({
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  console.log("\n=== INBOUND PAYMENT RECORDS ===");
  console.log("Total records: " + inbound.length);
  for (const i of inbound) {
    console.log(
      `  id=${i.endToEndId.slice(0, 30)}  status=${i.status}  amount=${i.amount}  currency=${i.currency}  source=${i.sourceFormat}`,
    );
  }

  // Wallet balances
  const wallets = await prisma.wallet.findMany({
    include: { account: { select: { code: true, balance: true, currency: true } } },
    take: 20,
  });
  console.log("\n=== WALLET BALANCES ===");
  for (const w of wallets) {
    if (Number(w.account.balance) > 0) {
      console.log(
        `  wallet=${w.walletAddress}  balance=${w.account.balance}  currency=${w.account.currency}  account=${w.account.code}`,
      );
    }
  }

  // Platform reserve accounts
  const reserves = await prisma.account.findMany({
    where: { code: { startsWith: "PLATFORM:RESERVE" } },
    select: { code: true, balance: true, currency: true },
  });
  console.log("\n=== PLATFORM RESERVES ===");
  for (const r of reserves) {
    console.log(`  ${r.code}  balance=${r.balance}  currency=${r.currency}`);
  }
}

main()
  .catch((e) => console.error("ERROR:", e.message))
  .finally(() => prisma.$disconnect());
