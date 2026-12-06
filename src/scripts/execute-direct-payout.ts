// src/scripts/execute-direct-payout.ts
import { config } from "../config/index.js";
import { prisma } from "../core/database.js";
import { ledgerService } from "../modules/ledger/ledger.module.js";
import { logger } from "../core/logger.js";
import { Decimal } from "../core/decimal.js";
import { generateReference } from "../shared/utils/crypto.js";

async function executeDirectPayout() {
  console.log("Starting direct ledger payout for LOUIS CALTEN...");

  try {
    // Get the platform reserve account code
    const reserveAccount = await prisma.account.findUnique({
      where: { code: "PLATFORM:RESERVE:USD" },
    });
    
    if (!reserveAccount) {
      throw new Error("PLATFORM:RESERVE:USD account not found");
    }
    console.log(`Platform Reserve Account ID: ${reserveAccount.id}`);
    console.log(`Platform Reserve Balance: ${reserveAccount.balance}`);

    // Verify sufficient balance
    const amount = new Decimal("50000");
    const currentBalance = new Decimal(reserveAccount.balance);
    
    if (currentBalance.lt(amount)) {
      throw new Error(`Insufficient funds. Required: $${amount.toString()}, Available: $${currentBalance.toString()}`);
    }

    // Create journal entry for the payout
    const reference = generateReference("PAYOUT");
    const journalRef = `JE-DIRECT-LEDGER-PAYOUT-${reference}`;

    console.log(`Creating journal entry: ${journalRef}`);

    const entry = await ledgerService.postEntry({
      reference: journalRef,
      entryType: "PAYOUT",
      description: "Direct ledger payout to LOUIS CALTEN INTERNATIONAL LLP",
      source: "DIRECT_PAYOUT",
      postedBy: "system",
      metadata: {
        recipient: "LOUIS CALTEN INTERNATIONAL LLP",
        bank: "Community Federal Savings Bank",
        routing: "026073008",
        account: "8335373337",
        externalReference: "PAYOUT-LOUIS-CALTEN-20261127",
        initiatedAt: new Date().toISOString(),
        ledgerOnly: true,
      },
      lines: [
        { accountCode: "PLATFORM:RESERVE:USD", debit: amount.toString(), credit: "0" },
        { accountCode: "SYSTEM-FUNDING-USD", debit: "0", credit: amount.toString() },
      ],
    });

    console.log("\n✓ DIRECT LEDGER PAYOUT CREATED SUCCESSFULLY!");
    console.log(`Journal Entry Reference: ${entry.reference}`);
    console.log(`Status: ${entry.status}`);
    console.log(`Entry Type: ${entry.entryType}`);

    // Print journal lines
    console.log("\nJournal Lines:");
    for (const line of entry.lines) {
      const account = line.account;
      console.log(`  ${account.code}: Debit=${line.debit}, Credit=${line.credit}`);
    }

    await prisma.$disconnect();
    process.exit(0);
  } catch (error) {
    console.error("\n✗ DIRECT PAYOUT FAILED:", error);
    if (error instanceof Error) {
      console.error("Error details:", error.message);
    }
    await prisma.$disconnect();
    process.exit(1);
  }
}

executeDirectPayout();
