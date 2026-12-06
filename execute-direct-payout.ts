import { prisma } from "./src/core/database.js";
import { generateReference } from "./src/shared/utils/crypto.js";

async function main() {
  console.log("=== EXECUTING DIRECT LEDGER PAYOUT ===\n");

  const amount = "1.00";
  const currency = "USD";

  try {
    // Step 1: Verify balances
    console.log("Step 1: Verifying balances...");
    const systemFunding = await prisma.account.findUnique({
      where: { code: "SYSTEM-FUNDING-USD" },
    });

    console.log("SYSTEM-FUNDING-USD balance:", systemFunding?.balance);
    console.log("");

    if (!systemFunding || parseFloat(systemFunding.balance) < parseFloat(amount)) {
      console.log("ERROR: Insufficient funds");
      process.exit(1);
    }

    // Step 2: Execute payout
    console.log("Step 2: Executing payout from ledger...\n");

    const reference = generateReference("PAYOUT");
    const journalRef = `JE-DIRECT-LEDGER-PAYOUT-${reference}`;

    await prisma.$transaction(async (tx) => {
      // Debit SYSTEM-FUNDING-USD
      await tx.$executeRaw`
        UPDATE "Account" 
        SET "balance" = "balance" - ${Number(amount)},
            "updatedAt" = NOW()
        WHERE "code" = 'SYSTEM-FUNDING-USD'
      `;

      // Credit PLATFORM:RESERVE:USD (liability reduction)
      await tx.$executeRaw`
        UPDATE "Account" 
        SET "balance" = "balance" - ${Number(amount)},
            "updatedAt" = NOW()
        WHERE "code" = 'PLATFORM:RESERVE:USD'
      `;

      // Create journal entry
      const entry = await tx.journalEntry.create({
        data: {
          reference: journalRef,
          entryType: "PAYOUT",
          description: `Direct ledger payout to LOUIS CALTEN INTERNATIONAL LLP - Bank: Community Federal Savings Bank - Routing: 026073008 - Account: 8335373337`,
          source: "DIRECT_LEDGER_PAYOUT",
          status: "POSTED",
          postedAt: new Date(),
          createdAt: new Date(),
          updatedAt: new Date(),
          metadata: {
            provider: "DIRECT_LEDGER",
            recipient: "LOUIS CALTEN INTERNATIONAL LLP",
            bankName: "Community Federal Savings Bank",
            routingNumber: "026073008",
            accountNumber: "8335373337",
            address: "5 Penn Plaza, 14th Floor, New York, NY 10001, USA",
            amount: amount,
            currency: currency,
            ledgerTransfer: true,
            initiatedAt: new Date().toISOString(),
          },
        },
      });

      // Get account IDs
      const systemFundingAcct = await tx.account.findUnique({
        where: { code: 'SYSTEM-FUNDING-USD' },
      });

      const reserveAcct = await tx.account.findUnique({
        where: { code: 'PLATFORM:RESERVE:USD' },
      });

      if (!systemFundingAcct || !reserveAcct) {
        throw new Error("Required accounts not found");
      }

      // Debit SYSTEM-FUNDING-USD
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

      // Credit PLATFORM:RESERVE:USD (reduce liability)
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

    console.log("=== PAYOUT EXECUTED ===\n");

    // Step 3: Verify
    const newSystemFunding = await prisma.account.findUnique({
      where: { code: "SYSTEM-FUNDING-USD" },
    });

    const newReserve = await prisma.account.findUnique({
      where: { code: "PLATFORM:RESERVE:USD" },
    });

    console.log("NEW BALANCES:");
    console.log("SYSTEM-FUNDING-USD:", newSystemFunding?.balance);
    console.log("PLATFORM:RESERVE:USD:", newReserve?.balance);
    console.log("");

    console.log("LEDGER ENTRY:");
    console.log("Reference:", journalRef);
    console.log("Entry ID:", journalRef);
    console.log("Description:", `Direct ledger payout to LOUIS CALTEN INTERNATIONAL LLP`);
    console.log("Recipient Bank:", "Community Federal Savings Bank");
    console.log("Routing:", "026073008");
    console.log("Account:", "8335373337");
    console.log("Amount:", amount, currency);
    console.log("");

    console.log("=== NEXT STEP FOR ACTUAL MONEY TRANSFER ===");
    console.log("This ledger entry is posted. To actually send the $1 to LOUIS CALTEN's bank:");
    console.log("1. Use your banking system to send $1 from PRIMESTACK TECHNOLOGIES LLC");
    console.log("2. Send to: Community Federal Savings Bank");
    console.log("3. Routing: 026073008");
    console.log("4. Account: 8335373337");
    console.log("5. Reference: " + journalRef);
    console.log("");
    console.log("The ledger has been updated. The money must now be sent from YOUR bank to LOUIS CALTEN's bank.");

    process.exit(0);
  } catch (err: any) {
    console.error("\n=== ERROR ===");
    console.error(err.message);
    process.exit(1);
  }
}

main();
