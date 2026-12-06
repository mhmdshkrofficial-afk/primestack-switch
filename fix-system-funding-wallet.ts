import { prisma } from "./src/core/database.js";
import { WalletService } from "./src/modules/wallet/wallet.service.js";
import { LedgerService } from "./src/modules/ledger/ledger.service.js";

async function fix() {
  console.log("=== FIXING SYSTEM-FUNDING-USD WALLET ===\n");

  // Initialize services
  const ledgerService = new LedgerService(prisma);
  const walletService = new WalletService(prisma, ledgerService);

  // Check if wallet already exists
  const systemFundingAccount = await prisma.account.findUnique({
    where: { code: "SYSTEM-FUNDING-USD" },
  });

  if (!systemFundingAccount) {
    console.log("SYSTEM-FUNDING-USD account not found!");
    process.exit(1);
  }

  console.log("SYSTEM-FUNDING-USD Account:");
  console.log("  ID:", systemFundingAccount.id);
  console.log("  Code:", systemFundingAccount.code);
  console.log("  Balance:", systemFundingAccount.balance);
  console.log("");

  // Check for existing wallet
  const existingWallet = await prisma.wallet.findFirst({
    where: { accountId: systemFundingAccount.id },
  });

  if (existingWallet) {
    console.log("Wallet already exists:", existingWallet.walletAddress);
    console.log("Checking virtual accounts...");
    
    const virtualAccounts = await prisma.virtualAccount.findMany({
      where: { walletId: existingWallet.id },
    });
    
    if (virtualAccounts.length === 0) {
      console.log("No virtual accounts found. Provisioning Wise virtual account...");
      try {
        const va = await walletService.createVirtualAccount(existingWallet.walletAddress, "USD");
        console.log("Created virtual account:", va.externalId);
      } catch (error) {
        console.log("Error creating virtual account:", error);
      }
    } else {
      console.log("Virtual accounts found:", virtualAccounts.length);
      for (const va of virtualAccounts) {
        console.log("  VA:", va.externalId, va.provider);
      }
    }
    
    process.exit(0);
  }

  // Create wallet for SYSTEM-FUNDING
  console.log("Creating wallet for SYSTEM-FUNDING-USD...");
  console.log("");

  try {
    const wallet = await walletService.createWallet({
      walletAddress: "SYSTEM-FUNDING-USD",
      label: "System Funding USD",
      type: "TREASURY",
      currency: "USD",
      preferredLang: "en",
    });

    console.log("Created wallet:", wallet.walletAddress);
    console.log("Wallet Account:", wallet.account.code);
    console.log("");

    // Provision Wise virtual account
    console.log("Provisioning Wise virtual account...");
    const va = await walletService.createVirtualAccount(wallet.walletAddress, "USD");
    
    console.log("Created virtual account:", va.externalId);
    console.log("Provider:", va.provider);
    console.log("");
    
    // Check the Wise balance
    const { getWiseBalance } = await import("./src/modules/wallet/wise-virtual-account.js");
    const wiseBalance = await getWiseBalance("USD");
    
    console.log("Wise Balance Check:");
    console.log("  Balance ID:", wiseBalance?.balanceId);
    console.log("  Amount:", wiseBalance?.amount);
    console.log("");

    console.log("=== FIX COMPLETE ===");
    process.exit(0);
  } catch (error) {
    console.log("Error:", error);
    process.exit(1);
  }
}

fix();
