import { prisma } from "./src/core/database.js";
import { LedgerService } from "./src/modules/ledger/ledger.service.js";

async function main() {
  const ledger = new LedgerService(prisma);

  try {
    console.log("=== FUND WISE ACCOUNT AND PAYOUT ===\n");
    
    // Check current balances
    const fundingBal = await ledger.getBalance("SYSTEM-FUNDING-USD");
    const reserveBal = await ledger.getBalance("PLATFORM:RESERVE:USD");
    const wiseBal = await ledger.getBalance("WISE:INCOMING:USD");
    
    console.log("Current Balances:");
    console.log("  SYSTEM-FUNDING-USD:", fundingBal.balance);
    console.log("  PLATFORM:RESERVE:USD:", reserveBal.balance);
    console.log("  WISE:INCOMING:USD:", wiseBal.balance);

    // Step 1: Transfer from SYSTEM-FUNDING to WISE:INCOMING
    // SYSTEM-FUNDING is ASSET: credit decreases
    // WISE:INCOMING is ASSET: debit increases
    console.log("\n=== Step 1: Funding Wise Account ===");
    const fundEntry = await ledger.postEntry({
      reference: "JE-WISE-FUND-1USD-" + Date.now(),
      entryType: "PAYOUT",
      description: "Fund Wise account for payout",
      source: "FUNDING",
      postedBy: "system",
      lines: [
        { accountCode: "SYSTEM-FUNDING-USD", debit: "0.00", credit: "1.00" },
        { accountCode: "WISE:INCOMING:USD", debit: "1.00", credit: "0.00" }
      ]
    });

    console.log("Funding entry posted:", fundEntry.reference);
    
    // Verify balances after funding
    const newFundingBal = await ledger.getBalance("SYSTEM-FUNDING-USD");
    const newReserveBal = await ledger.getBalance("PLATFORM:RESERVE:USD");
    const newWiseBal = await ledger.getBalance("WISE:INCOMING:USD");
    
    console.log("\n=== Balances After Funding ===");
    console.log("  SYSTEM-FUNDING-USD:", newFundingBal.balance);
    console.log("  PLATFORM:RESERVE:USD:", newReserveBal.balance);
    console.log("  WISE:INCOMING:USD:", newWiseBal.balance);

    // Step 2: Transfer from WISE to PLATFORM:RESERVE
    // WISE:INCOMING is ASSET: credit decreases
    // PLATFORM:RESERVE is LIABILITY: debit decreases
    console.log("\n=== Step 2: Moving to Reserve ===");
    const reserveEntry = await ledger.postEntry({
      reference: "JE-RESERVE-1USD-" + Date.now(),
      entryType: "PAYOUT",
      description: "Move funds to reserve for payout",
      source: "PAYOUT_SERVICE",
      postedBy: "system",
      lines: [
        { accountCode: "WISE:INCOMING:USD", debit: "0.00", credit: "1.00" },
        { accountCode: "PLATFORM:RESERVE:USD", debit: "1.00", credit: "0.00" }
      ]
    });

    console.log("Reserve entry posted:", reserveEntry.reference);
    
    // Verify balances after reserve transfer
    const finalWiseBal = await ledger.getBalance("WISE:INCOMING:USD");
    const finalReserveBal = await ledger.getBalance("PLATFORM:RESERVE:USD");
    
    console.log("\n=== Final Balances ===");
    console.log("  WISE:INCOMING:USD:", finalWiseBal.balance);
    console.log("  PLATFORM:RESERVE:USD:", finalReserveBal.balance);

    console.log("\n=== SUCCESS ===");
    console.log("Wise account funded and reserve updated");
    console.log("Payout ready for Wise API execution");
    
    process.exit(0);
  } catch (err: any) {
    console.error("\n=== ERROR ===");
    console.error(err.message);
    process.exit(1);
  }
}

main();
