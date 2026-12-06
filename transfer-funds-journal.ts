import { prisma } from "./src/core/database.js";
import { LedgerService } from "./src/modules/ledger/ledger.service.js";

async function transfer() {
  console.log("=== TRANSFERRING FUNDS TO TEST-RESERVE ===\n");

  const ledgerService = new LedgerService(prisma);

  // Check balances
  const systemFundingAccount = await prisma.account.findUnique({
    where: { code: "SYSTEM-FUNDING-USD" },
  });

  const reserveAccount = await prisma.account.findFirst({
    where: { code: { startsWith: "WALLET-TEST-RESERVE-001-USD" } },
  });

  if (!systemFundingAccount || !reserveAccount) {
    console.log("Accounts not found!");
    process.exit(1);
  }

  console.log("Current Balances:");
  console.log("  SYSTEM-FUNDING-USD:", systemFundingAccount.balance);
  console.log("  TEST-RESERVE-001:", reserveAccount.balance);
  console.log("");

  // Transfer $1 from SYSTEM-FUNDING to TEST-RESERVE via journal entry
  console.log("Creating journal entry for $1 transfer...");
  
  try {
    const entry = await ledgerService.postEntry({
      reference: `JE-FUND-RESERVE-1USD-${Date.now()}`,
      entryType: "TRANSFER",
      description: "Transfer funds from SYSTEM-FUNDING to TEST-RESERVE for payout",
      source: "SYSTEM",
      lines: [
        {
          accountCode: "SYSTEM-FUNDING-USD",
          debit: "1",
          credit: "0",
        },
        {
          accountCode: reserveAccount.code,
          debit: "0",
          credit: "1",
        },
      ],
    });

    console.log("Journal entry created:", entry.reference);
    console.log("");

    // Check new balances
    const newSystemFunding = await prisma.account.findUnique({
      where: { code: "SYSTEM-FUNDING-USD" },
    });

    const newReserve = await prisma.account.findUnique({
      where: { code: reserveAccount.code },
    });

    console.log("New Balances:");
    console.log("  SYSTEM-FUNDING-USD:", newSystemFunding?.balance);
    console.log("  TEST-RESERVE-001:", newReserve?.balance);
    console.log("");

    // Check the Wise balance
    const { getWiseBalance } = await import("./src/modules/wallet/wise-virtual-account.js");
    const wiseBalance = await getWiseBalance("USD");
    
    console.log("Wise Balance Check:");
    console.log("  Balance ID:", wiseBalance?.balanceId);
    console.log("  Amount:", wiseBalance?.amount);
    console.log("");

    if (wiseBalance && parseFloat(wiseBalance.amount) >= 1) {
      console.log("=== READY FOR PAYOUT ===");
    } else {
      console.log("WARNING: Wise balance still insufficient");
    }

    process.exit(0);
  } catch (error) {
    console.log("Error:", error);
    process.exit(1);
  }
}

transfer();
