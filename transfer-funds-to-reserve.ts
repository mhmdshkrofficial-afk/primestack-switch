import { prisma } from "./src/core/database.js";
import { WalletService } from "./src/modules/wallet/wallet.service.js";
import { LedgerService } from "./src/modules/ledger/ledger.service.js";

async function transfer() {
  console.log("=== TRANSFERRING FUNDS TO TEST-RESERVE ===\n");

  const ledgerService = new LedgerService(prisma);
  const walletService = new WalletService(prisma, ledgerService);

  // Check balances
  const systemFundingAccount = await prisma.account.findUnique({
    where: { code: "SYSTEM-FUNDING-USD" },
  });

  const reserveWallet = await prisma.wallet.findUnique({
    where: { walletAddress: "TEST-RESERVE-001" },
    include: { account: true },
  });

  if (!systemFundingAccount || !reserveWallet) {
    console.log("Accounts not found!");
    process.exit(1);
  }

  console.log("Current Balances:");
  console.log("  SYSTEM-FUNDING-USD:", systemFundingAccount.balance);
  console.log("  TEST-RESERVE-001:", reserveWallet.account.balance);
  console.log("");

  // Transfer $1 from SYSTEM-FUNDING to TEST-RESERVE
  console.log("Transferring $1 from SYSTEM-FUNDING-USD to TEST-RESERVE-001...");
  
  try {
    const result = await walletService.transfer({
      sourceAddress: "SYSTEM-FUNDING-USD",
      destinationAddress: "TEST-RESERVE-001",
      amount: "1",
      currency: "USD",
      description: "Transfer funds for payout",
    });

    console.log("Transfer successful!");
    console.log("");

    // Check new balances
    const newSystemFunding = await prisma.account.findUnique({
      where: { code: "SYSTEM-FUNDING-USD" },
    });

    const newReserve = await prisma.wallet.findUnique({
      where: { walletAddress: "TEST-RESERVE-001" },
      include: { account: true },
    });

    console.log("New Balances:");
    console.log("  SYSTEM-FUNDING-USD:", newSystemFunding?.balance);
    console.log("  TEST-RESERVE-001:", newReserve?.account.balance);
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
