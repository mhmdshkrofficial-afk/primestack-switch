import { prisma } from "./src/core/database.js";

async function main() {
  // Find the payout entry
  const entry = await prisma.journalEntry.findFirst({
    where: {
      reference: {
        contains: "BANK-OUT",
      },
    },
    orderBy: {
      createdAt: "desc",
    },
    include: {
      lines: {
        include: {
          account: true,
        },
      },
    },
  });

  if (!entry) {
    console.log("No payout entry found");
    process.exit(0);
  }

  console.log("=== LATEST PAYOUT ENTRY ===");
  console.log("Reference:", entry.reference);
  console.log("Type:", entry.entryType);
  console.log("Source:", entry.source);
  console.log("Description:", entry.description);
  console.log("Status:", entry.status);
  console.log("Posted at:", entry.postedAt);
  console.log("\n=== JOURNAL LINES ===");

  for (const line of entry.lines) {
    console.log(`${line.account.code} | Type: ${line.account.type} | Debit: ${line.debit} | Credit: ${line.credit}`);
  }

  // Check the beneficiary wallet's bank account
  console.log("\n=== CHECKING WALLET BANK ACCOUNT ===");
  const wallet = await prisma.wallet.findFirst({
    where: {
      accountId: {
        contains: "BANK-a4b19f36",
      },
    },
    include: {
      beneficiaries: true,
    },
  });

  if (wallet) {
    console.log("Wallet address:", wallet.walletAddress);
    console.log("Wallet type:", wallet.type);
    console.log("Beneficiaries:", JSON.stringify(wallet.beneficiaries, null, 2));
  } else {
    console.log("No wallet found with BANK account");
  }

  process.exit(0);
}

main();
