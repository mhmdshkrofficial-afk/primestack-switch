import { prisma } from "./src/core/database.js";
import { LedgerService } from "./src/modules/ledger/ledger.service.js";

async function main() {
  const ledger = new LedgerService(prisma);

  try {
    console.log("=== PAYOUT SCRIPT ===");
    
    // Check current balances first
    const fundingBal = await ledger.getBalance("SYSTEM-FUNDING-USD");
    const reserveBal = await ledger.getBalance("PLATFORM:RESERVE:USD");
    
    console.log("Current SYSTEM-FUNDING-USD balance:", fundingBal.balance);
    console.log("Current PLATFORM:RESERVE:USD balance:", reserveBal.balance);

    // Send 1 USD from SYSTEM-FUNDING-USD to PLATFORM:RESERVE:USD
    // SYSTEM-FUNDING-USD is ASSET: credit decreases balance (money leaving)
    // PLATFORM:RESERVE:USD is LIABILITY: debit decreases liability (money distributed)
    const entry = await ledger.postEntry({
      reference: "JE-BANK-OUT-1USD-" + Date.now(),
      entryType: "PAYOUT",
      description: "Payout to LOUIS CALTEN USA bank account",
      source: "PAYOUT_SERVICE",
      postedBy: "system",
      lines: [
        { accountCode: "SYSTEM-FUNDING-USD", debit: "0.00", credit: "1.00" },
        { accountCode: "PLATFORM:RESERVE:USD", debit: "1.00", credit: "0.00" }
      ]
    });

    console.log("\n=== ENTRY POSTED ===");
    console.log("Reference:", entry.reference);
    console.log("Total Debits:", entry.lines.reduce((sum, l) => sum + parseFloat(l.debit), 0));
    console.log("Total Credits:", entry.lines.reduce((sum, l) => sum + parseFloat(l.credit), 0));
    
    // Verify balances after
    const newFundingBal = await ledger.getBalance("SYSTEM-FUNDING-USD");
    const newReserveBal = await ledger.getBalance("PLATFORM:RESERVE:USD");
    
    console.log("\n=== BALANCES AFTER ===");
    console.log("SYSTEM-FUNDING-USD balance:", newFundingBal.balance);
    console.log("PLATFORM:RESERVE:USD balance:", newReserveBal.balance);
    
    console.log("\n=== SUCCESS ===");
    console.log("1 USD sent to bank account");
    
    process.exit(0);
  } catch (err: any) {
    console.error("\n=== ERROR ===");
    console.error(err.message);
    process.exit(1);
  }
}

main();
