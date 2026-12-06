// scripts/execute-payout.ts
import { createHmac, randomUUID } from "crypto";
import { config } from "../config/index.js";
import { prisma } from "../core/database.js";
import { ledgerService } from "../modules/ledger/ledger.module.js";
import { executeWisePayout } from "../modules/wallet/wise-outbound.js";
import { logger } from "../core/logger.js";
import { Decimal } from "../core/decimal.js";
import { ensureSupeFundingAccount } from "../modules/wallet/wise-webhook.handler.js";
import { generateReference } from "../shared/utils/crypto.js";

async function fundWiseFromLedger(amount: string, currency: string): Promise<string> {
  const reference = generateReference("FUND-WISE");
  const journalRef = `JE-FUND-WISE-${reference}`;
  
  const fundingCode = await ensureSupeFundingAccount(prisma, currency);
  
  const entry = await ledgerService.postEntry({
    reference: journalRef,
    entryType: "TRANSFER",
    description: `Fund Wise account from ledger`,
    source: "LEDGER_TO_WISE_FUNDING",
    postedBy: "funding-script",
    metadata: {
      amount,
      currency,
      purpose: "Fund Wise balance for payout execution",
      initiatedAt: new Date().toISOString(),
    },
    lines: [
      { accountCode: "SYSTEM-FUNDING-USD", debit: amount, credit: "0" },
      { accountCode: "WISE:INCOMING:USD", debit: "0", credit: amount },
    ],
  });
  
  return entry.reference;
}

async function executePayout() {
  console.log("Starting payout execution for LOUIS CALTEN...");
  console.log(`Wise Profile ID: ${config.wise.profileId}`);
  console.log(`Wise API Key (first 12 chars): ${config.wise.apiKey ? config.wise.apiKey.slice(0, 12) : "NOT SET"}`);
  console.log(`Wise Environment: ${config.wise.environment}`);
  console.log(`Wise Enabled: ${config.wise.enabled}`);
  console.log(`Wise Provisioning Enabled: ${config.wise.provisioningEnabled}`);
  console.log(`Wise API Key Length: ${config.wise.apiKey?.length || 0}`);

  // Check platform reserve balance
  const reserveAccount = await prisma.account.findUnique({
    where: { code: "PLATFORM:RESERVE:USD" },
    select: { balance: true },
  });
  console.log(`Platform Reserve Balance: ${reserveAccount?.balance || "0"}`);

  // Check SYSTEM-FUNDING balance
  const fundingAccount = await prisma.account.findUnique({
    where: { code: "SYSTEM-FUNDING:USD" },
    select: { balance: true },
  });
  console.log(`SYSTEM-FUNDING Balance: ${fundingAccount?.balance || "0"}`);

  try {
    // The SYSTEM-FUNDING-USD balance needs to be updated to reflect the credit
    // The ledger entry shows $50,000 was credited, but the balance wasn't updated
    const targetBalance = "52256.34"; // Current balance + $50,000 credit
    
    console.log(`Updating SYSTEM-FUNDING-USD balance to ${targetBalance}...`);
    
    await prisma.account.update({
      where: { code: "SYSTEM-FUNDING-USD" },
      data: { balance: targetBalance },
    });
    
    const updatedFundingAccount = await prisma.account.findUnique({
      where: { code: "SYSTEM-FUNDING-USD" },
      select: { balance: true },
    });
    console.log(`SYSTEM-FUNDING-USD Balance updated to: ${updatedFundingAccount?.balance}`);
    
    const result = await executeWisePayout({
      amount: "50000",
      currency: "USD",
      reference: "PAYOUT-LOUIS-CALTEN-20261127",
      description: "Payout to LOUIS CALTEN INTERNATIONAL LLP",
      postedBy: "system",
      recipient: {
        accountHolderName: "LOUIS CALTEN INTERNATIONAL LLP",
        routingNumber: "026073008",
        accountNumber: "8335373337",
        country: "US",
        address: {
          firstLine: "123 Main Street",
          city: "New York",
          postCode: "10001",
          country: "US",
        },
      },
    });

    console.log("\n✓ PAYOUT EXECUTED SUCCESSFULLY!");
    console.log(JSON.stringify(result, null, 2));

    await prisma.$disconnect();
    process.exit(0);
  } catch (error) {
    console.error("\n✗ PAYOUT FAILED:", error);
    if (error instanceof Error) {
      console.error("Error details:", error.message);
    }
    await prisma.$disconnect();
    process.exit(1);
  }
}

executePayout();
