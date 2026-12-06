import { prisma } from "./src/core/database.js";

async function query() {
  await prisma.$connect();
  const wallets = await prisma.wallet.findMany({
    where: { type: 'TREASURY' },
    include: { account: true, virtualAccounts: true }
  });
  console.log('Treasury Wallets:');
  for (const w of wallets) {
    console.log('Address:', w.walletAddress);
    console.log('Account:', w.account.code);
    console.log('Balance:', w.account.balance);
    console.log('Virtual Accounts:', w.virtualAccounts.length);
    for (const va of w.virtualAccounts) {
      console.log('  VA:', va.externalId, va.provider);
    }
    console.log('');
  }
  process.exit(0);
}

query();
