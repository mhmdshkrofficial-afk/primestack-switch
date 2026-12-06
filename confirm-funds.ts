import { prisma } from "./src/core/database.js";
import { logger } from "./src/core/logger.js";
import { ledgerService } from "./src/modules/ledger/ledger.module.js";
import { generateReference } from "./src/shared/utils/crypto.js";

async function main() {
  console.log("=== CONFIRM PENDING FUNDS ===\n");

  // Find all recent InboundPayment records
  const recent = await prisma.inboundPayment.findMany({
    where: {
      currency: "USD",
      status: { in: ["PENDING", "CONFIRMED", "CREDITED"] },
    },
    orderBy: { createdAt: "desc" },
    take: 15,
  });

  console.log(`Found ${recent.length} InboundPayment records:\n`);

  for (const p of recent) {
    console.log("ID:", p.id);
    console.log("End-to-End ID:", p.endToEndId);
    console.log("Amount:", p.amount, p.currency);
    console.log("Status:", p.status);
    console.log("Source:", p.source);
    console.log("Source Format:", p.sourceFormat);
    console.log("Journal Entry:", p.journalEntryRef || "NONE");
    console.log("Created:", p.createdAt);
    console.log("Credited:", p.creditedAt || "NOT CREDITED");
    console.log("");
  }

  // Check if any pending payments have no journal entry
  const pendingWithoutEntry = recent.filter(p => p.status === "PENDING" && !p.journalEntryRef);
  
  if (pendingWithoutEntry.length > 0) {
    console.log(`\nFound ${pendingWithoutEntry.length} pending payments without journal entries.\n`);
    
    for (const p of pendingWithoutEntry) {
      console.log("Creating ledger entry for pending payment:", p.endToEndId);
      
      // Create journal entry
      const journalRef = `SUPE-${generateReference("FUND")}`;
      
      try {
        await ledgerService.postEntry({
          reference: journalRef,
          entryType: "TRANSFER",
          description: `Wise inbound: INCOMING_PAYMENT — ${p.sender || "unknown"} — ${p.endToEndId}`,
          source: "WISE_WEBHOOK",
          postedBy: "system-confirm",
          metadata: {
            supeFormat: "MANUAL_CONFIRM",
            originalReference: p.endToEndId,
            sender: p.sender,
            senderAccount: p.senderAccount,
            currency: p.currency,
            amount: p.amount.toString(),
            destination: "SYSTEM-FUNDING-USD",
            ingestedAt: new Date().toISOString(),
          },
          lines: [
            { accountCode: "SYSTEM-FUNDING-USD", debit: p.amount.toString(), credit: "0" },
            { accountCode: "PLATFORM:RESERVE:USD", debit: "0", credit: p.amount.toString() },
          ],
        });

        // Update InboundPayment status
        await prisma.inboundPayment.update({
          where: { id: p.id },
          data: {
            status: "CREDITED",
            journalEntryRef: journalRef,
            creditedAt: new Date(),
            confirmedAt: new Date(),
          },
        });

        console.log("✓ Journal entry created:", journalRef);
        console.log("✓ InboundPayment status updated to CREDITED");
        console.log("");
      } catch (err: any) {
        console.log("✗ Error:", err.message);
        console.log("");
      }
    }
  } else {
    console.log("All pending payments already have journal entries or are credited.");
  }

  // Check current balances
  console.log("\n=== CURRENT BALANCES ===");
  const systemFunding = await prisma.account.findUnique({
    where: { code: "SYSTEM-FUNDING-USD" },
  });
  const reserve = await prisma.account.findUnique({
    where: { code: "PLATFORM:RESERVE:USD" },
  });

  console.log("SYSTEM-FUNDING-USD:", systemFunding?.balance);
  console.log("PLATFORM:RESERVE:USD:", reserve?.balance);

  process.exit(0);
}

main();
