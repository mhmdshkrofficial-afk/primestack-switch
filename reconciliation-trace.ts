import { prisma } from "./src/core/database.js";
import { config } from "./src/config/index.js";
import { logger } from "./src/core/logger.js";

async function main() {
  console.log("=== COMPLETE RECONCILIATION TRACE ===\n");

  const currency = "USD";
  
  // Step 1: Check funding uploads (pacs.008)
  console.log("=== STEP 1: FUNDING UPLOADS (pacs.008) ===");
  const fundingUploads = await prisma.inboundPayment.findMany({
    where: {
      currency: currency,
      status: { in: ["CREDITED", "CONFIRMED", "PENDING"] },
      sourceFormat: "pacs.008",
    },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  console.log(`Found ${fundingUploads.length} funding uploads for ${currency}`);
  for (const upload of fundingUploads) {
    console.log(`  Upload ID: ${upload.id}`);
    console.log(`  End-to-End ID: ${upload.endToEndId}`);
    console.log(`  Amount: ${upload.amount?.toString()} ${upload.currency}`);
    console.log(`  Status: ${upload.status}`);
    console.log(`  Source: ${upload.sourceFormat} / ${upload.source}`);
    console.log(`  Merchant ID: ${upload.merchantId}`);
    console.log(`  Journal Entry: ${upload.journalEntryRef}`);
    console.log(`  Credited At: ${upload.creditedAt}`);
    console.log(`  Confirmed At: ${upload.confirmedAt}`);
    console.log("");
  }

  // Step 2: Check ledger entries for funding
  console.log("=== STEP 2: LEDGER ENTRIES (WISE_WEBHOOK) ===");
  const fundingEntries = await prisma.journalEntry.findMany({
    where: {
      entryType: "TRANSFER",
      source: "WISE_WEBHOOK",
      "lines": {
        some: {
          account: { code: { contains: "SYSTEM-FUNDING" } },
          credit: { gt: 0 },
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 5,
    include: {
      lines: {
        include: { account: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  console.log(`Found ${fundingEntries.length} funding ledger entries`);
  for (const entry of fundingEntries) {
    console.log(`  Entry: ${entry.reference}`);
    console.log(`  Source: ${entry.source}`);
    console.log(`  Description: ${entry.description}`);
    console.log("  Lines:");
    for (const line of entry.lines) {
      console.log(`    ${line.account.code} (${line.account.type}): Debit=${line.debit}, Credit=${line.credit}`);
    }
    console.log(`  Metadata: ${JSON.stringify(entry.metadata)}`);
    console.log("");
  }

  // Step 3: Check current account balances
  console.log("=== STEP 3: CURRENT ACCOUNT BALANCES ===");
  const fundingAccounts = await prisma.account.findMany({
    where: {
      code: {
        in: ["SYSTEM-FUNDING-USD", "PLATFORM:RESERVE:USD", "WISE:INCOMING:USD"],
      },
    },
  });

  for (const account of fundingAccounts) {
    console.log(`${account.code} (${account.type}): ${account.balance.toString()}`);
  }
  console.log("");

  // Step 4: Check wallet mappings for TREASURY/RESERVE wallets
  console.log("=== STEP 4: WALLET MAPPINGS ===");
  const wallets = await prisma.wallet.findMany({
    where: {
      currency: currency,
      type: { in: ["TREASURY", "RESERVE", "SETTLEMENT"] },
    },
    include: {
      account: true,
      virtualAccounts: true,
    },
  });

  console.log(`Found ${wallets.length} wallets for ${currency}`);
  for (const wallet of wallets) {
    console.log(`Wallet: ${wallet.walletAddress}`);
    console.log(`  Type: ${wallet.type}`);
    console.log(`  Account ID: ${wallet.accountId}`);
    console.log(`  Account Code: ${wallet.account.code}`);
    console.log(`  Currency: ${wallet.currency}`);
    console.log(`  Virtual Accounts: ${wallet.virtualAccounts.length}`);
    for (const va of wallet.virtualAccounts) {
      console.log(`    - Provider: ${va.provider}`);
      console.log(`      External ID: ${va.externalId}`);
      console.log(`      Account Number: ${va.accountNumber}`);
      console.log(`      Active: ${va.active}`);
    }
    console.log("");
  }

  // Step 5: Check if there's a wallet linked to SYSTEM-FUNDING
  console.log("=== STEP 5: SYSTEM-FUNDING WALLET LINK ===");
  const systemFundingAccount = await prisma.account.findUnique({
    where: { code: "SYSTEM-FUNDING-USD" },
  });

  if (systemFundingAccount) {
    const systemFundingWallet = await prisma.wallet.findFirst({
      where: { accountId: systemFundingAccount.id },
      include: { virtualAccounts: true },
    });

    if (systemFundingWallet) {
      console.log(`SYSTEM-FUNDING-USD linked to wallet: ${systemFundingWallet.walletAddress}`);
      console.log(`  Wallet Type: ${systemFundingWallet.type}`);
      console.log(`  Wallet Currency: ${systemFundingWallet.currency}`);
      for (const va of systemFundingWallet.virtualAccounts) {
        console.log(`  Virtual Account:`);
        console.log(`    Provider: ${va.provider}`);
        console.log(`    External ID (Balance ID): ${va.externalId}`);
        console.log(`    Account Number: ${va.accountNumber}`);
        console.log(`    Active: ${va.active}`);
      }
    } else {
      console.log("No wallet found linked to SYSTEM-FUNDING-USD");
    }
  }

  // Step 6: Check for failed webhooks
  console.log("\n=== STEP 6: FAILED WEBHOOKS ===");
  const failedWebhooks = await prisma.inboundPayment.findMany({
    where: {
      currency: currency,
      status: "REJECTED",
    },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  console.log(`Found ${failedWebhooks.length} rejected inbound payments`);
  for (const failed of failedWebhooks) {
    console.log(`  ID: ${failed.id}`);
    console.log(`  End-to-End: ${failed.endToEndId}`);
    console.log(`  Amount: ${failed.amount?.toString()} ${failed.currency}`);
    console.log(`  Status: ${failed.status}`);
    console.log(`  Source: ${failed.sourceFormat}`);
    console.log(`  Rejection Reason: ${failed.rejectionReason}`);
  }

  // Step 7: Check VirtualAccount for Wise balance ID
  console.log("\n=== STEP 7: VIRTUAL ACCOUNTS WITH WISE BALANCE ID ===");
  const virtualAccounts = await prisma.virtualAccount.findMany({
    where: {
      currency: currency,
      active: true,
      externalId: { not: null },
    },
    include: {
      wallet: {
        include: {
          account: true,
        },
      },
    },
  });

  console.log(`Found ${virtualAccounts.length} virtual accounts with balance ID`);
  for (const va of virtualAccounts) {
    console.log(`Virtual Account:`);
    console.log(`  Wallet: ${va.wallet?.walletAddress || 'N/A'}`);
    console.log(`  Wallet Type: ${va.wallet?.type || 'N/A'}`);
    console.log(`  Provider: ${va.provider}`);
    console.log(`  External ID (Balance ID): ${va.externalId}`);
    console.log(`  Account Number: ${va.accountNumber}`);
    console.log(`  Currency: ${va.currency}`);
    console.log(`  Account ID: ${va.wallet?.accountId || 'N/A'}`);
    console.log(`  Account Code: ${va.wallet?.account?.code || 'N/A'}`);
  }

  console.log("\n=== TRACE COMPLETE ===");
  process.exit(0);
}

main();
