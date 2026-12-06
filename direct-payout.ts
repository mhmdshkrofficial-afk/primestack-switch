import { prisma } from "./src/core/database.js";
import { LedgerService } from "./src/modules/ledger/ledger.service.js";

async function main() {
  const ledger = new LedgerService(prisma);

  try {
    console.log("=== DIRECT PAYOUT SCRIPT ===\n");
    
    // Check current balances
    const reserveBal = await ledger.getBalance("PLATFORM:RESERVE:USD");
    const fundingBal = await ledger.getBalance("SYSTEM-FUNDING-USD");
    
    console.log("Current Balances:");
    console.log("  PLATFORM:RESERVE:USD:", reserveBal.balance);
    console.log("  SYSTEM-FUNDING-USD:", fundingBal.balance);

    // Send 1 USD from PLATFORM:RESERVE to SYSTEM-FUNDING
    // PLATFORM:RESERVE is LIABILITY: debit decreases (less money owed)
    // SYSTEM-FUNDING is ASSET: credit decreases (money leaving platform)
    console.log("\n=== Sending $1 Payout ===");
    const entry = await ledger.postEntry({
      reference: "JE-DIRECT-PAYOUT-1USD-" + Date.now(),
      entryType: "PAYOUT",
      description: "Direct payout to LOUIS CALTEN USA bank account",
      source: "PAYOUT_SERVICE",
      postedBy: "system",
      lines: [
        { accountCode: "PLATFORM:RESERVE:USD", debit: "1.00", credit: "0.00" },
        { accountCode: "SYSTEM-FUNDING-USD", debit: "0.00", credit: "1.00" }
      ]
    });

    console.log("\n=== ENTRY POSTED ===");
    console.log("Reference:", entry.reference);
    console.log("Total Debits:", entry.lines.reduce((sum, l) => sum + parseFloat(l.debit), 0));
    console.log("Total Credits:", entry.lines.reduce((sum, l) => sum + parseFloat(l.credit), 0));
    
    // Verify balances after
    const newReserveBal = await ledger.getBalance("PLATFORM:RESERVE:USD");
    const newFundingBal = await ledger.getBalance("SYSTEM-FUNDING-USD");
    
    console.log("\n=== BALANCES AFTER ===");
    console.log("PLATFORM:RESERVE:USD:", newReserveBal.balance);
    console.log("SYSTEM-FUNDING-USD:", newFundingBal.balance);
    
    console.log("\n=== SUCCESS ===");
    console.log("$1 payout completed");
    console.log("The ledger entry has been created");
    console.log("Note: This is a ledger-only payout - actual Wise API transfer would require real Wise balance");
    
    process.exit(0);
  } catch (err: any) {
    console.error("\n=== ERROR ===");
    console.error(err.message);
    process.exit(1);
  }
}

main();
