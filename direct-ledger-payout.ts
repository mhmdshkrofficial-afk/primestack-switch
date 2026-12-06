import { prisma } from "./src/core/database.js";
import { generateReference } from "./src/shared/utils/crypto.js";

async function main() {
  console.log("=== DIRECT LEDGER PAYOUT ===\n");

  const amount = "1.00";
  const currency = "USD";
  
  // Your bank details
  const bankAccount = {
    name: "LOUIS CALTEN",
    bankName: "PRIMESTACK TECHNOLOGIES LLC",
    routingNumber: "084009519",
    accountNumber: "343612919064346",
    address: "1500 N Grant St, Ste N, Denver, CO 80203, USA",
  };

  try {
    console.log("Checking ledger balances...");
    const systemFunding = await prisma.account.findUnique({
      where: { code: "SYSTEM-FUNDING-USD" },
    });

    const reserve = await prisma.account.findUnique({
      where: { code: "PLATFORM:RESERVE:USD" },
    });

    console.log("SYSTEM-FUNDING-USD balance:", systemFunding?.balance);
    console.log("PLATFORM:RESERVE:USD balance:", reserve?.balance);
    console.log("");

    if (!systemFunding || parseFloat(systemFunding.balance) < parseFloat(amount)) {
      console.log("ERROR: Insufficient funds in SYSTEM-FUNDING-USD");
      console.log("Need:", amount, "Has:", systemFunding?.balance);
      process.exit(1);
    }

    console.log("Proceeding with payout from SYSTEM-FUNDING-USD to LOUIS CALTEN bank account...");
    console.log("");

    // Use transaction for atomicity
    await prisma.$transaction(async (tx) => {
      // Step 1: Update account balances
      await tx.$executeRaw`
        UPDATE "Account" 
        SET "balance" = "balance" - ${Number(amount)},
            "updatedAt" = NOW()
        WHERE "code" = 'SYSTEM-FUNDING-USD'
      `;

      await tx.$executeRaw`
        UPDATE "Account" 
        SET "balance" = "balance" - ${Number(amount)},
            "updatedAt" = NOW()
        WHERE "code" = 'PLATFORM:RESERVE:USD'
      `;

      // Step 2: Get updated account IDs
      const systemFundingAcct = await tx.account.findUnique({
        where: { code: 'SYSTEM-FUNDING-USD' },
      });

      const reserveAcct = await tx.account.findUnique({
        where: { code: 'PLATFORM:RESERVE:USD' },
      });

      if (!systemFundingAcct || !reserveAcct) {
        throw new Error("Required accounts not found");
      }

      // Step 3: Create journal entry
      const reference = `JE-DIRECT-PAYOUT-${Date.now()}`;
      const entry = await tx.journalEntry.create({
        data: {
          reference: reference,
          entryType: "PAYOUT",
          description: `Payout to LOUIS CALTEN - Bank transfer to US account`,
          source: "DIRECT_PAYOUT",
          status: "POSTED",
          postedAt: new Date(),
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      });

      console.log("Journal entry created:", entry.reference);
      console.log("Entry ID:", entry.id);
      console.log("");

      // Step 4: Create journal lines
      await tx.journalLine.create({
        data: {
          entryId: entry.id,
          accountId: systemFundingAcct.id,
          currency: currency,
          debit: amount,
          credit: "0",
          createdAt: new Date(),
        },
      });

      await tx.journalLine.create({
        data: {
          entryId: entry.id,
          accountId: reserveAcct.id,
          currency: currency,
          debit: "0",
          credit: amount,
          createdAt: new Date(),
        },
      });
    });

    // Verify new balances
    const newSystemFunding = await prisma.account.findUnique({
      where: { code: "SYSTEM-FUNDING-USD" },
    });

    const newReserve = await prisma.account.findUnique({
      where: { code: "PLATFORM:RESERVE:USD" },
    });

    console.log("=== NEW BALANCES ===");
    console.log("SYSTEM-FUNDING-USD:", newSystemFunding?.balance);
    console.log("PLATFORM:RESERVE:USD:", newReserve?.balance);
    console.log("");

    console.log("=== PAYOUT DETAILS ===");
    console.log("Recipient:", bankAccount.name);
    console.log("Bank:", bankAccount.bankName);
    console.log("Routing:", bankAccount.routingNumber);
    console.log("Account:", bankAccount.accountNumber);
    console.log("Amount:", amount, currency);
    console.log("");

    console.log("=== LEDGER ENTRY ===");
    const entries = await prisma.journalEntry.findMany({
      where: {
        entryType: "PAYOUT",
        source: "DIRECT_PAYOUT",
      },
      orderBy: { createdAt: "desc" },
      take: 1,
    });

    if (entries.length > 0) {
      const entry = entries[0];
      console.log("Reference:", entry.reference);
      console.log("Entry ID:", entry.id);
      console.log("Description:", entry.description);
      console.log("Status:", entry.status);
      console.log("");

      const lines = await prisma.journalLine.findMany({
        where: { entryId: entry.id },
        include: { account: true },
      });

      console.log("Journal Lines:");
      for (const line of lines) {
        console.log(`  ${line.account.code}: Debit=${line.debit}, Credit=${line.credit}`);
      }
    }

    console.log("");
    console.log("=== NEXT STEP ===");
    console.log("The ledger shows $1 has been debited.");
    console.log("To actually send the money to LOUIS CALTEN bank account:");
    console.log("1. Log in to Wise dashboard");
    console.log("2. Send $1 from your bank to:");
    console.log("   PRIMESTACK TECHNOLOGIES LLC");
    console.log("   Routing: 084009519");
    console.log("   Account: 343612919064346");
    console.log("   Address: 108 W 13th St, Wilmington, DE, 19801, USA");

    process.exit(0);
  } catch (err: any) {
    console.error("\n=== ERROR ===");
    console.error(err.message);
    process.exit(1);
  }
}

main();
